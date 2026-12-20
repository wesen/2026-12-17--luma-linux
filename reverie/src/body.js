
   // Each segment is lofted from a continuous profile. Frilling, ridges,
   // pigment bands, cilia and vascular filaments grow in local coordinates.
   function growBody(plan){
      r=random(plan.s^0x6772);
      const {nodes,rules,skin}=plan,{ink,tip,milk,main,band,light}=skin;
      const maps=[],small=plan.k>0;
      const restFrame=tissueFrame(plan);restFrame.phase=plan.phase;
      articulate(plan,restFrame,0,quietInputs);
      const offset=positions.length,net=coreSkin(plan,restFrame,small),marking=instance();
      const basis=restFrame.m,W=nodes[0].w;
      // The mantle's broken bands stay in rest coordinates during motion.
      for(let v=0;v<net.pos.length;v+=3){
         const x=net.pos[v],y=net.pos[v+1],z=net.pos[v+2];
         const t=((x-basis[0])*basis[6]+(y-basis[1])*basis[7]+(z-basis[2])*basis[8])/nodes[0].len;
         const banded=sin(t*16.3+2*sin(4*z+plan.spin))>.80;
         const col=t>.87?tip:banded?paint(main,milk,.43):main;
         vert(x,y,z,C(col),C(band),8,marking)
      }
      for(let vertId of net.idx)index.push(vertId+offset/3);
      let junctions=0,organs=0;
      for(let n of nodes){
         const start=positions.length,L=n.len,w=n.w,h=rules[n.type],end=n.children.length===0,port=n.i===plan.exchangeAt;
         if(n.children.length>1)junctions++;
         if(end)organs++;
         let N=small?8:12,M=small?7:10,key=instance(),begin=start/3;
         const P=end?tip:main,A=n.type%3?milk:tip,B=n.type%2?band:ink;
         // A tapered internal fibre joins the tissue to its parent.
         if(n.parent>=0)cane(0,-.02,0,0,L,0,.44*w,.23*w,main,ink,8,6);
         begin=positions.length/3;
         if(n.i>0){
         for(let j=0;j<=M;j++){
            const t=j/M,b=sin(t*pi),a=t+h.tilt*b*.48;
            const radius=w*(.011+pow(max(.0001,b),h.exponent)*(1+h.waist*sin(2*pi*t))*(1+h.flare*(t-.34)));
            for(let k=0;k<N;k++){
               const theta=k*TAU/N+h.spin*t;
               const fluted=1+h.seam*cos(h.lobes*theta+t*4);
               const edge=cos(theta)*radius*fluted*h.flat,fin=radius*sin(theta)*fluted*(1+h.rim*.32);
               const spot=h.ocelli>.61&&abs(t-.64)<.115&&k%4===0,ring=t>.67&&t<.83&&h.ocelli<.48;
               const colour=spot?light:ring?band:k%h.veins===0&&h.veins>1?paint(P,A,.51):P;
               vert(edge+h.tilt*w*b,L*a,fin,C(colour),C(spot?tip:B),end?7:8,key,0,.86+.17*t+.044*cos(3*theta))
            }
         }
         strip(begin,N,M);
         }
         if(!n.i){
            orb(0,0,0,w*.58,w*.54,w*.54,main,ink,8,7,5,.054);
            if(!small||end)for(let side of [-1,1]){
              orb(w*.30*side,0,w*.51,w*.21,w*.21,w*.21,ink,band,8,6,4);
              orb(w*.32*side,w*.036,w*.659,w*.123,w*.122,w*.123,light,tip,3,5,3)
            }
         }
         const leafs=end?h.spines:0;
         for(let j=0;j<leafs;j++){
            const d=(.1+j/max(leafs,1))*.67,a=j%2?pi*.5:-pi*.5,span=(1.18-d)*L*h.rim*.64;
            blade(0,L*d,0,a,span*.61,span,span*.19,j%2?P:A,B,7,0,5,h.tilt)
         }
         if(h.lattice||!n.i&&h.ocelli>.63){
            let u=w*h.sail*.38;
            for(let sign of [-1,1]){
               const index0=positions.length/3,mark=instance();
               for(let j=0;j<=9;j++){
                  const v=j/9,b=sin(pi*v);
                  for(let k=0;k<4;k++){
                     const t=k/3;
                     vert(.13*sign*u*sin(v*pi*h.lobes)*t,L*v+.18*u*t*b,sign*b*(w+u*1.54)*t,
                        C(k===3?milk:j%2?tip:P),C(B),7,mark)
                  }
               }
               strip(index0,4,9,false,false)
            }
         }
         if(end||port){
            const f=port?max(h.filaments,2):h.filaments;
            for(let j=0;j<f;j++){
               const a=TAU*j/f+h.spin,b=(.51+h.seam)*L,l=L*(.48+h.rim*.41),u=cos(a)*b,v=sin(a)*b;
               tube([[0,L*.83,0,w*.19],[u*.62,L+.19*l,v*.62,w*.11],[u,L+.57*l,v,w*.074],[u*.81,L+l,v*.81,.003]],j%2?P:milk,B,2,4,2,.037);
               if(h.ocelli>.43||port)orb(u*.81,L+l,v*.81,w*.24,w*.39,w*.24,port?light:A,tip,3,5,4,.012)
            }
            if(port||h.ocelli<.21){
               const d=port?max(.071,w*.79):w*.43;
               orb(0,L,0,d,d*1.26,d,port?light:tip,P,3,8,5,.03)
            }
         }
         maps.push({n,start,end:positions.length})
      }
      const walk=walkingRig(plan,maps);
      const mesh=flush(group,plan.name),geometry=mesh.geometry,pa=geometry.attributes.position,na=geometry.attributes.normal;
      const rest=pa.array.slice(),initial=na.array.slice(),socket=vec();
      // The mantle rests in body space. Each segment has its own space, shifted so no two match.
      const limb=new Float32Array(pa.count);
      for(const {n,start,end} of maps)limb.fill(.73*(n.i+1),start/3,end/3);
      pinPattern(mesh,plan.scale,i=>limb[i]);
      pa.setUsage(T.DynamicDrawUsage);na.setUsage(T.DynamicDrawUsage);
      geometry.boundingSphere=new T.Sphere(vec(),plan.reach*2.76);
      mesh.scale.setScalar(plan.scale);
      const skinning=bindSkin(net,offset,restFrame.m,initial);
      const stats={supports:plan.support.pairs*2,joints:nodes.length,segments:nodes.length,organs,forks:junctions};
      function pose(b,draw){
         const m=b.frame.m,scale=plan.scale;
         mesh.position.copy(b.position);mesh.rotation.y=b.yaw;mesh.updateMatrix();
         const idx=plan.exchangeAt*12,L=nodes[plan.exchangeAt].len;
         socket.set(m[idx]+m[idx+6]*L,m[idx+1]+m[idx+7]*L,m[idx+2]+m[idx+8]*L).applyMatrix4(mesh.matrix);
         if(!draw)return;
         const x=pa.array,v=na.array;
         skinning(x,v,b.frame.m);const legs=walk(b);
         for(let part of maps){
            const m=part.leg?legs:b.frame.m;
            const {start,end,n}=part,i=n.i*12,gene=plan.tissue[n.type??0],store=b.inflation[gene.intake];
            const puff=part.leg?1:1+.027*sin(b.frame.phase*1.22+n.phase)+gene.swelling*store*store*.65+.19*(n.i===plan.exchangeAt?b.pulse:0);
            for(let j=start;j<end;j+=3){
               const a=rest[j]*puff,q=rest[j+1],c=rest[j+2]*puff;
               const nx=initial[j],ny=initial[j+1]*puff,nz=initial[j+2];
               x[j]=m[i]+m[i+3]*a+m[i+6]*q+m[i+9]*c;
               x[j+1]=m[i+1]+m[i+4]*a+m[i+7]*q+m[i+10]*c;
               x[j+2]=m[i+2]+m[i+5]*a+m[i+8]*q+m[i+11]*c;
               v[j]=m[i+3]*nx+m[i+6]*ny+m[i+9]*nz;
               v[j+1]=m[i+4]*nx+m[i+7]*ny+m[i+10]*nz;
               v[j+2]=m[i+5]*nx+m[i+8]*ny+m[i+11]*nz
            }
         }
         pa.needsUpdate=true;na.needsUpdate=true
      }
      return {mesh,socket,pose,stats}
   }

