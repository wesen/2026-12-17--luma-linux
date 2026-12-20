
   function creatures(){
      const colony=designColony(geo,rec.i,rec.j);
      if(!colony)return;
      const {species,relationships,goods,environment:env,flux,X,Z,i,j}=colony;
      const sx=X-ox,sz=Z-oz;
      const animals=species.map(plan=>{
         const frame=tissueFrame(plan),rig=growBody(plan),k=plan.k,a=2.39996*k+species[0].phase;
         const d=k?1.23+.21*k:0,x=sx+d*cos(a),z=sz+d*sin(a);
         const charge=new Float32Array(goods.length);
         for(let id of plan.needs)charge[id]=.06+.14*(.5+.5*cos(id+plan.phase));
         charge[plan.offer]=plan.reaction.initial;
         frame.phase=plan.phase;
         return {plan,rig,charge,inflation:charge.slice(),angular:0,stride:0,ledge:0,repose:0,registers:new Float64Array(40),frame,socket:rig.socket,position:vec(x,0,z),velocity:vec(),inputs:new Float64Array(10),
          yaw:a,energy:.61,pulse:0,near:0,task:'',action:'',sent:0,received:0,drive:0,lost:0}
      });
      const leader=species[0];
      const entry={name:leader.name,biome:colony.id,key:i+'/'+j,homeX:X,homeZ:Z,detail:colony.network,
        x:X,z:Z,y:0,r:leader.size,plan:colony,members:animals,stage:'roam',edge:0,observed:0,contact:0,clock:0,lastGift:null,tick,
        flows:relationships.map(r=>({amount:0,last:-4,count:0,pressure:0})),probe:{time:1,light:1,proximity:-1,blocked:-1,food:1,gravity:1,still:false,feedback:1,spacing:1,yield:1,dwell:1,pull:1,scent:1,exclude:-1,couple:1,cost:1,moisture:1,reach:1,priority:1,burn:1,portion:1,drag:1,eddy:1,frequency:1,memory:1}};

      const originals=animals.map(a=>a.plan);
      entry.visits={grazed:0,rested:0};
      entry.rewrite=(key,value,member=0)=>{
         // Reinterpret the source genome, including controller selection,
         // instead of warping the visible result of the last edit.
         let a=animals[member],p=JSON.parse(JSON.stringify(originals[member])),v=value,randomize=random(1037+v*19);
         if(key==='depth')p.depth=v;
         if(key==='budget')p.budget=v;
         if(key==='lift'){p.lift=v;if(v>.55)p.support.pairs=0}
         if(key==='division')p.rules[0].emit[0].repeat=v;
         if(key==='arc')p.rules[0].emit[0].arc=v;
         if(key==='inclination')p.rules[0].emit[0].tilt+=v;
         for(let [i,h] of p.rules.entries()){
            if(key==='membrane'){h.rim*=v;h.sail*=v;h.lattice=v>.34}
            if(key==='fluting')h.seam=v;
            if(key==='cilia')h.filaments=v;
            if(key==='girth')h.width*=v;
            if(key==='length'&&i)h.length*=v;
            if(key==='flatten')h.flat*=v;
            if(key==='spiral')h.spin+=v;
            if(key==='grip'&&i)h.grip*=v;
            for(let branch of h.emit){
               if(key==='attachment'){branch.at=v;branch.spread=0}
               if(key==='roll')branch.roll+=v;
               if(key==='shrink')branch.shrink=v;
               if(key==='recursion'&&randomize()<v)branch.into=branch.alternate=i;
               if(key==='offspring'&&v>0){
                   branch.into=floor(randomize()*p.rules.length);
                   branch.roll+=randomize()-.5;branch.bend+=randomize()-.5
               }
            }
         }
         p.nodes=develop(p.rules,p.budget,p.depth);
         if(!p.nodes[p.exchangeAt]||p.nodes[p.exchangeAt].children.length)p.exchangeAt=p.nodes.length-1;
         fitController(p,p.s^0xd65ac3,key==='trials'?v:6);
         for(let h of p.controller.motor){
           if(key==='delay')h.lag+=v;
           if(key==='sweep')h.amp*=v;
           if(key==='phase'){h.lag*=v;h.offset*=v}
         }
         if(key==='phase')p.controller.scatter*=v;
         if(key==='wiring')entry.probe.feedback=v;
         const old=a.rig.mesh;
         const rig=growBody(p);old.removeFromParent();old.geometry.dispose();
         let f=tissueFrame(p);f.phase=a.frame.phase;articulate(p,f,0,a.inputs);
         Object.assign(a,{rig,socket:rig.socket,plan:p,frame:f});
         rig.pose(a,true);return rig.stats
      };


      rec.fauna.push(entry);
      const from=vec(),to=vec(),offset=vec(),tail=vec(),dir=vec();
      let shown=false,streamColor=-1,age=0,last;

      const stream=[];
      for(let m=0;m<11;m++){
         orb(0,0,0,1,1.12,1,'#fff8dc','#f49d68',3,6,4);
         const bead=flush(group,'Pollen');bead.visible=false;stream.push(bead)
      }
      const thread=[];
      for(let m=0;m<7;m++){
         cane(0,0,0,0,1,0,.016,.016,'#ffe6aa','#c17d6d',2,4);
         const part=flush(group,'Feeding thread');part.visible=false;thread.push(part)
      }
      function signal(edge,source,sink,amount,time){
         if(amount<=0){
           if(shown){for(let s of stream)s.visible=false;for(let s of thread)s.visible=false;shown=false}
           return
         }
         shown=true;
         const {offer,how}=edge,probe=how==='thread',chorus=edge.density<.36,harvest=!probe;
         if(streamColor!==offer){
           const hue=C(goods[offer].color);streamColor=offer;
           for(let s of stream){
              const {albedo,shade}=s.geometry.attributes;
              for(let i=0;i<albedo.count;i++){
                 albedo.setXYZ(i,...hue);
                 shade.setXYZ(i,hue[0]*.94,hue[1]*.79,hue[2]*.8)
              }
              albedo.needsUpdate=shade.needsUpdate=true
           }
         }
         from.copy(source.socket);to.copy(sink.socket);
         const bend=edge.stiffness*amount;
         const point=(v,a)=>{
            const b=sin(pi*a)*bend;
            return v.lerpVectors(from,to,a).add(offset.set(b*.68*cos(time*2+a*4),b,b*.62*sin(time*2+a*4)))
         };
         for(let j=0;j<thread.length;j++){
            const s=thread[j];s.visible=probe;
            if(!probe)continue;
            point(s.position,j/7);point(tail,(j+1)/7);
            dir.subVectors(tail,s.position);
            s.scale.set(amount,dir.length()*1.07,amount);s.quaternion.setFromUnitVectors(up,dir.normalize())
         }
         for(let j=0;j<stream.length;j++){
            const s=stream[j],q=(time*edge.conductance*.53+j*.733)%1;
            point(s.position,q);
            if(chorus||harvest){
               let arc=TAU*j*.381+time*2,b=(harvest?.179:.115)*sin(q*pi);
               s.position.x+=b*cos(arc);s.position.z+=b*sin(arc);s.position.y+=b*sin(arc*1.7)
            }
            s.visible=chorus||harvest||j<5;
            s.scale.setScalar((.021+.048*(.5+.5*cos(j*2.39)))*(.48+.6*sin(pi*q))*amount)
         }
      }

      
      // Each colony finds an appealing feeding patch from its current
      // position. The environment, metabolic signals and the previous course
      // contribute to the next decision. No curves or waypoints are stored.
      const drift=random(colony.address^leader.s^0x1e92af);
      let direction=drift()*TAU,travelled=0,rest=0,remain=0,check=0;
      const pace=.55+drift()*.45,range=12+drift()*6.4;
      const refuge={x:sx,z:sz,y:at(sx,sz),vx:0,vz:0};
      const destination={x:sx,z:sz};
      const barriers=[];
      let pasture=null,dining=null,visitor=null,previous=null,arrived=0,stops=0;
      // A shared, smoothly blended action weight drives locomotion, body
      // height, metabolism and the final contact solve. Stride stays in phase.
      const sprout={socket:vec()},dust={offer:0,how:'spores',density:.24,stiffness:.21,conductance:1.15};
      function chooseSite(radius,t){
         pasture=null;
         const stone=(stops++%3===1||animals.some(a=>a.energy<.14))!== (leader.lift>.8&&stops%4===0);
         let best=Infinity;
         for(const r of resources){
            if((r.kind==='stone')!==stone||r===previous)continue;
            const x=r.x-ox,z=r.z-oz,d=hypot(x-refuge.x,z-refuge.z);
            if(d<3.35||d>12.2||hypot(x-sx,z-sz)>radius||r.y-oy>at(x,z)+1.6)continue;
            const value=hypot(x-destination.x,z-destination.z)+abs(d-7)*.54+(1-r.stock)*3;
            if(value>=best||barriers.some(o=>hypot(o.x-r.x,o.z-r.z)<o.r+.5&&o.base<r.y+1.5))continue;
            best=value;pasture=r
         }
         if(pasture){destination.x=pasture.x-ox;destination.z=pasture.z-oz}
      }
      function settle(){
        dining=pasture;previous=pasture;arrived=0;
        if(!dining)return;
        const stone=dining.kind==='stone';
        rest=(stone?7.7:5.6)+drift()*2.2;
        let best=-Infinity;
        for(const b of animals){
           const d=hypot(b.position.x-destination.x,b.position.z-destination.z);
           const score=(stone?1-b.energy-.22*b.plan.size:b.need)+.28*drift()-.63*d;
           if(score>best){best=score;visitor=b}
        }
        sprout.socket.set(destination.x,dining.y-oy,destination.z);
        dust.offer=visitor.plan.offer;
        if(!stone){
           dining.stock=sat(dining.stock+.026*max(0,last-dining.last));
           dining.last=last
        }
      }
      const center=entry.center={x:X,z:Z,y:refuge.y};
      function checkTerrain(){
        barriers.length=0;
        for(const o of solid){
          const dx=o.x-X,dz=o.z-Z;
          if(dx*dx+dz*dz<(range+6+o.r)**2)barriers.push(o)
        }
      }
      function seek(time){
        let top=-Infinity;
        const n=animals.length;
        let appetite=0,temp=0,wet=0;
        for(const a of animals){
           const demand=a.need*(1+a.registers[a.plan.pathways.demand]);
           appetite+=demand;
           if(a.plan.reaction.catalyst===1)wet+=demand;
           if(a.plan.reaction.catalyst===0)temp+=demand
        }
        const interval=6.9+drift()*5.4;
        const radius=range*(.78+.22*min(1,travel));
        // Try more prospective directions on the side of the current heading.
        for(let j=0;j<19;j++){
           const bearing=direction+(drift()-.5)*(j<7?1.68:TAU);
           const ux=sin(bearing),uz=cos(bearing),d=interval*(.64+.49*drift());
           const px=refuge.x+ux*d,pz=refuge.z+uz*d;
           const wx=ox+px,wz=oz+pz,f=geo.at(wx,wz),r=hypot(px-sx,pz-sz);
           const damp=sat(.51-.14*f.y+.29*f.w[4]+.27*cos(.39*wz+.12*time));
           const light=.55+.29*sin(wx*.31+wz*.27+env.gradient+.15*time);
           const effort=abs(f.y-refuge.y);
           let score=.23*drift()+f.w[id]*.79+.47*f.trail+.63*cos(direction-bearing);
           score+=(wet*damp+temp*light)/max(1,appetite)*1.36;
           score-=max(0,r-radius*.76)*.24+max(0,r-radius)*1.8+.19*effort*(1-.5*leader.lift);
           // Prefer a clear corridor for the whole group. Approaching
           // individuals also steer around individual obstacles below.
           for(const o of barriers){
              const ax=o.x-ox-refuge.x,az=o.z-oz-refuge.z;
              const along=ax*ux+az*uz;
              if(along<.3||along>d+o.r)continue;
              const gap=abs(ax*uz-az*ux)-o.r;
              if(gap<.72)score-=min(2.47,(.72-gap)*1.51)
           }
           if(score>top){top=score;destination.x=px;destination.z=pz}
        }
        const dist=hypot(destination.x-sx,destination.z-sz);
        if(dist>radius){
          destination.x=sx+(destination.x-sx)*radius/dist;
          destination.z=sz+(destination.z-sz)*radius/dist
        }
        chooseSite(radius,time);
        direction=Math.atan2(destination.x-refuge.x,destination.z-refuge.z);
        remain=(interval/pace+5.7)/max(.35,travel);travelled=0
      }
      function migrate(dt,time){
         check-=dt;
         if(check<=0){checkTerrain();check=2.2}
         if(!travel){refuge.vx=refuge.vz=0;return}
         const dx=destination.x-refuge.x,dz=destination.z-refuge.z;
         const dist=hypot(dx,dz),vx=dx/max(.55,dist),vz=dz/max(.55,dist);
         if(rest>0){
            rest-=dt;
            if(rest<=0){visitor=null;dining=null;seek(time)}
         }else if(dist<.89||(remain-=dt)<0){
            if(pasture&&dist<1.6)settle();
            else {if(travelled>2.9)rest=drift()*(1.3+leader.size*1.72);if(!rest)seek(time)}
         }
         const speed=rest>0?0:(.63+.37*smooth((dist-.38)/3.7))*pace*travel;
         const blend=1-Math.exp(-dt*.86);
         refuge.vx=mix(refuge.vx,vx*speed,blend);refuge.vz=mix(refuge.vz,vz*speed,blend);
         refuge.x+=dt*refuge.vx;refuge.z+=dt*refuge.vz;
         travelled+=dt*hypot(refuge.vx,refuge.vz);
         refuge.y=at(refuge.x,refuge.z);
         let x=0,z=0;
         for(const a of animals){x+=a.position.x;z+=a.position.z}
         center.x=ox+x/animals.length;center.z=oz+z/animals.length;
         center.y=at(center.x-ox,center.z-oz)
      }
      function avoid(b,dt,solidRadius){
         const v=b.position,vel=b.velocity;
         for(let o of barriers){
            const dx=v.x+ox-o.x,dz=v.z+oz-o.z,r=o.r+solidRadius;
            if(abs(dx)>r+1.25||abs(dz)>r+1.25||v.y>o.top+.38||v.y<o.base-.58)continue;
            const d=max(.01,hypot(dx,dz));
            if(d>r+1.25)continue;
            const tx=dx/d,tz=dz/d,closing=-(vel.x*tx+vel.z*tz);
            const side=(vel.z*tx-vel.x*tz>=0?1:-1);
            const turn=side*sat(closing*1.24)*(1.25+r-d)*dt*1.65;
            const push=dt*max(0,r+.36-d)*2.31;
            vel.x+=tx*push-tz*turn;vel.z+=tz*push+tx*turn;
            if(d<r&&closing>0){
              vel.x+=tx*closing;vel.z+=tz*closing
            }
         }
      }


      function stage(type){entry.stage=type;age=0}
      function tick(t,eye){
         const distance=hypot(eye.x-center.x,eye.z-center.z),first=last===undefined;
         if(distance>45){rec.living.visible=false;return}
         rec.living.visible=true;
         if(!first&&t>=last&&t-last<(distance>32?.23:distance>21?.115:distance>14?.054:.00001))return;
         const ctl=entry.probe;
         let elapsed=first?0:min(.42,max(0,t-last))*ctl.time;last=t;
         const sub=distance<16?max(1,ceil(elapsed/.045)):max(1,ceil(elapsed/.12));
         for(let n=0;n<sub;n++)step(elapsed/sub,eye,first,n===sub-1)
      }
      function step(dt,eye,first,show){
         const ctl=entry.probe,time=entry.clock+=dt;age+=dt;
         // In situ energy production, conversion and consumption. Without
         // additional inputs a metabolism runs on its small basal production.
         for(let b of animals){
            const {plan:p,charge:A,position:v}=b,g=p.reaction;
            const light=sat(ctl.light*(.78-.36*env.shade+.23*sin(env.frequency*ctl.frequency*time+.71*v.x+.56*v.z)));
            const wet=sat((env.humidity+.28*cos(v.z+.21*time))*ctl.moisture);
            const air=.51+.32*sin(env.gradient+.51*v.x+.39*time);
            b.light=light;b.wet=wet;
            const circuit=p.pathways,x=metabolize(b,light,wet,air);let fuel=0,at=0;
            for(let m of p.needs){
               const r=min(A[m],dt*g.rate*ctl.burn*(.38+1.34*x[circuit.digestion[at++]])*(.41+.69*A[m]));
               A[m]-=r;fuel+=r;
            }
            const basal=g.production*(.5*[light,wet,air][g.catalyst]+.5*x[circuit.release])*ctl.food*flux;
            A[p.offer]=sat(A[p.offer]+dt*basal+fuel*g.yield*ctl.yield*(.45+x[circuit.conversion]*1.26));
            b.energy=sat(b.energy+dt*(basal*.18-.035*g.cost*ctl.cost-.012*b.drive)+fuel*g.yield*ctl.yield*(.45+x[circuit.conversion]*1.26));
            b.need=p.needs.reduce((a,m)=>a+1-A[m],0)/p.needs.length
         }
         migrate(dt,time);
         let best=-1,index=-1;
         for(let j=0;j<relationships.length;j++){
            const r=relationships[j],a=animals[r.from],b=animals[r.to],flow=entry.flows[j];
            const stock=a.charge[r.offer],hunger=1-b.charge[r.offer],d=a.position.distanceTo(b.position);
            const potential=(stock-.04)*hunger*(.34+1.44*a.registers[a.plan.pathways.secretion])*(.23+1.6*b.registers[b.plan.pathways.demand])*r.affinity*(1.26-b.energy*.48)/(1+.19*d);
            flow.pressure=max(0,potential);
            const score=potential*(1+.12*(time-flow.last))*(j===0?ctl.priority:1)/(1+.38*flow.count*ctl.memory);
            if(ctl.exclude!==r.from&&ctl.exclude!==r.to&&ctl.blocked!==j&&time-flow.last>1.35&&score>best&&stock>.12&&hunger>.1){best=score;index=j}
         }
         if(entry.stage==='roam'&&!dining&&index>=0&&age>.57&&best>.029){
            entry.edge=index;stage('approach')
         }
         const edge=relationships[entry.edge],source=animals[edge.from],sink=animals[edge.to],
            flow=entry.flows[entry.edge],exchange=entry.stage==='exchange';
         if((entry.stage==='approach'||exchange)&&(ctl.blocked===entry.edge||ctl.exclude===edge.from||ctl.exclude===edge.to))stage('roam');
         for(let b of animals){
            const {plan:p,frame:f,inputs:sense,position:v,velocity:vel}=b;
            const h=p.sensation,k=p.k;
            let gx=0,gz=0,signalling=0,coupling=0;
            const nearX=eye.x-ox-v.x,nearZ=eye.z-oz-v.z,d=hypot(nearX,nearZ);
            b.near=ctl.proximity>=0?ctl.proximity:1-smooth((d-.65)/h.range);
            const active=(entry.stage==='approach'||entry.stage==='exchange')&&(b===source||b===sink);
            // No trajectories. Each individual samples local gradients,
            // products, neighbours, motion, light, and the approaching viewer.
            for(let a of animals)if(a!==b){
               const dx=a.position.x-v.x,dz=a.position.z-v.z,r=max(.08,hypot(dx,dz));
               const takes=p.needs.includes(a.plan.offer),gives=a.plan.needs.includes(p.offer);
               const influence=(takes?.19*a.charge[a.plan.offer]*b.need:0)+(gives?.16*a.need*b.charge[p.offer]:0);
               const center=(a===source||a===sink)&&active;
               const gap=r-.56*ctl.spacing*(p.size+a.plan.size);
               const preference=center?.68*ctl.pull*(r-.43*edge.radius*ctl.spacing):influence*ctl.pull*(r-h.spread*ctl.spacing)+min(0,gap)*1.57;
               gx+=(dx*preference-dz*influence*h.turn*ctl.eddy)/r;
               gz+=(dz*preference+dx*influence*h.turn*ctl.eddy)/r;
               if(takes){signalling+=a.pulse/(.68+r);coupling+=sin(a.frame.phase-f.phase)*a.charge[a.plan.offer]/(.4+r)}
            }
            // The moving feeding area is a weak attractor. Individual thrust,
            // partner separation and food chemistry determine the actual route.
            const dx=refuge.x-v.x,dz=refuge.z-v.z,home=hypot(dx,dz);
            const attract=min(1.25,max(0,home-(k?1.35:1.0))*.49);
            const flowSpeed=(.69+.21*p.lift+.16*b.energy)*(.92+.12*cos(f.phase));
            const pull=(h.drag*ctl.drag+1.45)*(.37+.51*p.size)*flowSpeed/1.18;
            gx+=refuge.vx*pull;gz+=refuge.vz*pull;
            gx+=dx*attract+h.alert*b.near*nearX/(d+.32);
            gz+=dz*attract+h.alert*b.near*nearZ/(d+.32);
            // Give a close walker room. Begin turning aside before a
            // looming body can sweep through the first-person camera.
            const guard=.92+p.size*.82;
            if(d<guard+2.15&&abs(eye.y-v.y)<2.75){
               const avoidance=smooth(1-(d-guard)/2.15);
               const side=(nearZ*vel.x-nearX*vel.z>=0?1:-1);
               const force=3.45*avoidance+.74*max(0,guard-d);
               gx+=(nearZ*side*1.86*avoidance-nearX*force)/max(.21,d);
               gz+=(-nearX*side*1.86*avoidance-nearZ*force)/max(.21,d)
            }
            const visiting=b===visitor&&!active,stone=visiting&&dining.kind==='stone';
            const gapToSite=visiting?hypot(destination.x-v.x,destination.z-v.z):10;
            const blend=visiting?smooth((1.22-gapToSite)/.95)*smooth(rest/1.15):0;
            const fade=1-Math.pow(.5,dt/(visiting?.31:.42));
            b.repose=mix(b.repose,blend,fade);
            b.ledge=mix(b.ledge,stone?dining.y-oy:0,fade);
            if(visiting){
               const offset=stone?0:.24*p.size;
               const dx=destination.x-v.x,dz=destination.z-v.z;
               const near=1-smooth((gapToSite-.23)/1.1);
               const pull=3.46*(1-offset/max(offset+.01,gapToSite));
               gx=mix(gx,dx*pull,.83+.17*near);
               gz=mix(gz,dz*pull,.83+.17*near);
               if(b.repose>.48){
                  if(!arrived){entry.visits[stone?'rested':'grazed']++;arrived=1}
                  if(stone)b.energy=sat(b.energy+dt*.095*b.repose);
                  else{
                     const food=min(dining.stock,dt*.187*ctl.food*b.repose);
                     dining.stock-=food;dining.last=last;
                     b.energy=sat(b.energy+food*.7);
                     b.charge[p.offer]=sat(b.charge[p.offer]+food*.51)
                  }
               }
            }
            const scent=cos(.71*v.x+.56*v.z+env.frequency*ctl.frequency*time);
            gx+=(1-b.repose)*h.field*ctl.scent*(scent*.41+cos(env.gradient)*.14);
            gz+=(1-b.repose)*h.field*ctl.scent*(scent*.31+sin(env.gradient)*.14);
            sense[0]=b.near;sense[1]=b.need;sense[2]=b.light;sense[3]=b.wet;sense[4]=b.energy;
            sense[5]=b.charge[p.offer];sense[6]=signalling;sense[7]=coupling;sense[8]=sat(vel.length());sense[9]=active?1:0;
            for(let j=0;j<sense.length;j++)sense[j]*=ctl.feedback;
            f.phase+=sat(coupling*ctl.couple*h.gain*ctl.feedback,-1.6,1.6)*dt*tempo;
            const effort=min(1.08,3.52/p.controller.freq)*(.81+b.energy*.26)*(1+.16*sense[p.synapses[1]]);
            articulate(p,f,dt*effort*tempo*(1-.76*b.repose),sense,dt);
            b.drive=f.energy/max(1,p.nodes.length);
            const ux=f.cells[p.synapses[0]],uz=f.cells[p.synapses[2]],turn=f.cells[p.synapses[3]];
            const scale=p.scale,heading=Math.atan2(gx,gz)-p.bearing;
            const diff=heading-b.yaw;
            const tilt=Math.atan2(sin(diff),cos(diff));
            const omega=sat(tilt*(.32+.43*p.stiff)*min(1,hypot(gx,gz)*.82)+.19*turn+sat(f.yaw*scale*.13/max(dt,.001),-.18,.18),-.83,.83);
            b.angular=mix(b.angular,omega*(1-b.repose),1-Math.exp(-dt*2.36));b.yaw+=dt*b.angular;
            const u=sin(b.yaw),w=cos(b.yaw);
            const mass=.37+.51*p.size;
            const fx=scale*(w*f.dx+u*f.dz),fz=scale*(w*f.dz-u*f.dx);
            if(!first&&dt&&!ctl.still){
               const damp=Math.exp(-(h.drag*ctl.drag+1.45)*dt);
               vel.x=vel.x*damp+(gx+.19*ux)*dt*1.18/mass+sat(fx,-dt,dt)*1.17;
               vel.z=vel.z*damp+(gz+.19*uz)*dt*1.18/mass+sat(fz,-dt,dt)*1.17;
               avoid(b,dt,min(.64,.18+.22*p.size));
               vel.multiplyScalar(Math.exp(-4*b.repose*dt));
               vel.clampLength(0,1.21+.37*travel);
               // The reaction displacement accounts for fixed feet or swimming
               // strokes. The compliant drift term steers towards a resource.
               b.stride+=dt*(vel.length()+abs(b.angular)*p.size*.26)/max(.53,p.size*.69);
               v.x+=vel.x*dt+sat(fx,-dt*.95,dt*.95)*.36;
               v.z+=vel.z*dt+sat(fz,-dt*.95,dt*.95)*.36
            }
            const soil=max(.025,at(v.x,v.z)),foot=soil+max(p.support.pairs?.55*p.size:0,-f.low*scale+.025);
            const lift=sat((p.support.pairs?.04:p.lift)/ctl.gravity),alt=soil+p.buoy+.47*p.size+.22*uz+.24*b.energy+.32*b.near*h.alert;
            let target=mix(foot,max(foot,alt),lift);
            if(active){
               const other=b===source?sink:source;
               target=mix(target,max(foot,other.position.y),.51*lift)
            }
            const support=max(soil,b.ledge);
            const perch=support+max(.22*p.size,-f.low*scale+.021);
            const browse=visiting&&!stone?max(perch+.079,sprout.socket.y+.24*p.size+.046*cos(time*2.3)):perch;
            target=mix(target,browse,b.repose);
            v.y=first?target:max(mix(foot,perch,b.repose)-.053,mix(v.y,target,1-Math.exp(-dt*(2.21+3.2*(1-lift)))));
            const fill=1-Math.exp(-dt*1.39);
            for(const ink of p.needs)b.inflation[ink]=mix(b.inflation[ink],b.charge[ink],fill);
            b.pulse=mix(b.pulse,(.5+.5*sin(f.phase+turn))*(.21+.43*b.energy+(active?.38:0)),fill);
            b.action=lift>.72?'afloat':lift<.18?'grounded':'skimming';
            b.task=visiting&&b.repose>.4?(stone?'resting on stone':'grazing · '+dining.kind):active?entry.stage==='approach'?'converging':b===source?'giving':'receiving':b.energy<.24?'depleted':vel.length()>.29?'travelling':b.need>.8?'foraging':'metabolizing';
            b.rig.pose(b,show)
         }
         const c=animals[0].position;entry.x=ox+c.x;entry.y=c.y;entry.z=oz+c.z;
         const gap=source.socket.distanceTo(sink.socket);
         entry.contact=gap;
         const within=gap<=edge.radius*ctl.reach;
         if(show&&!exchange&&visitor&&visitor.repose>.25&&dining.kind!=='stone')
           signal(dust,sprout,visitor,min(.67,dining.stock*3)*visitor.repose,time);
         else if(show)signal(edge,source,sink,exchange&&within?min(1,.32+sin(pi*sat(age/(edge.dwell*ctl.dwell)))*1.29):0,time);
         if(entry.stage==='approach'){
            if(within)stage('exchange');
            else if(age>3.2){flow.last=time;stage('roam')}
         }else if(entry.stage==='exchange'){
            if(gap>edge.radius*ctl.reach*1.25){stage('approach');return}
            if(age>=edge.dwell*ctl.dwell&&within){
               const id=edge.offer,stock=source.charge[id],request=1-sink.charge[id];
               const moved=min(stock*.79,request,edge.rate*edge.conductance*ctl.portion);
               if(moved>.005){
                  source.charge[id]-=moved;sink.charge[id]+=moved;
                  flow.amount+=moved;flow.count++;source.sent++;sink.received++;
                  entry.observed++;entry.lastGift={index:entry.edge,at:time,amount:moved,distance:gap}
               }
               flow.last=time;stage('release')
            }
         }else if(entry.stage==='release'&&age>.24)stage('roam')
      }
      movers.push(tick)
   }

