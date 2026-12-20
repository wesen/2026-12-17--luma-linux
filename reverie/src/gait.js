
   // Choose support count and contact rhythm from the organism's own genes.
   // The root frame is the pelvis. Mirrored anchors do not require a spine.
   function walkingRig(plan,maps){
      const gait=plan.support,feet=[],basis=new Float64Array(gait.pairs*48);
      const {ink,band,tip,main}=plan.skin;
      const reach=plan.size/plan.scale;
      const yaw=plan.bearing,fx=sin(yaw),fz=cos(yaw);
      for(let i=0;i<gait.pairs;i++)for(const sign of [-1,1]){
         const lateral=sign*gait.base;
         const fore=gait.pairs>1?(i/(gait.pairs-1)-.5)*gait.span:0;
         const index=feet.length,thick=(.035+gait.bulk)*reach;
         feet.push({i,sign,lateral,fore,phase:(i*gait.offset+(sign<0?.5:0))%1,ground:null,prev:null,to:null});
         for(let j=0;j<2;j++){
            let start=positions.length;
            if(!j)tube([[0,0,0,thick*1.6],[0,.32,0,thick*1.24],[0,.76,0,thick*.54],[0,1,0,thick*.68]],main,band,8,7,2,.03);
            else{
               tube([[0,0,0,thick*.71],[0,.12,0,thick*.62],[0,.79,0,thick*.22],[0,1,0,thick*.27]],band,ink,8,6,2,.014);
               orb(0,.97,0,thick*.59,.048,thick*.95,tip,ink,8,6,4,.012)
            }
            maps.push({n:{i:index*2+j},leg:true,start,end:positions.length})
         }
      }
      const Y=vec(),X=vec(),Z=vec(),B=vec(),H=vec(),F=vec(),K=vec(),P=vec(),D=vec();
      function put(a,b,i){
         Y.subVectors(b,a);X.set(Y.z,0,-Y.x);
         if(X.lengthSq()<.00001)X.set(1,0,0);else X.normalize();
         Z.crossVectors(X,Y).normalize();
         a.toArray(basis,i);X.toArray(basis,i+3);Y.toArray(basis,i+6);Z.toArray(basis,i+9)
      }
      // Stance fixes an endpoint in world space. During swing the foot
      // arcs toward a prediction, then a two-bone solve gives the knee.
      function walk(b){
         if(!feet.length)return basis;
         const cs=cos(b.yaw),sn=sin(b.yaw),v=b.position,scale=plan.scale,size=plan.size;
         for(let [i,leg] of feet.entries()){
            const {lateral,fore,sign}=leg;
            const xx=fx*fore+fz*lateral,zz=fz*fore-fx*lateral;
            H.set(xx*.47*reach,-.06*reach,zz*.47*reach);
            const cycle=(b.stride+leg.phase)%1;
            const x=v.x+(cs*xx+sn*zz)*size,z=v.z+(cs*zz-sn*xx)*size;
            let u=sat((cycle-gait.duty)/(1-gait.duty));
            if(!leg.ground){
               leg.ground=vec(x,max(.024,at(x,z)),z);leg.prev=leg.ground.clone();leg.to=leg.ground.clone()
            }
            if(u>0){
               if(!leg.lifted){leg.prev.copy(leg.ground);leg.lifted=true}
               const ahead=gait.advance*(1-b.repose);
               P.set(x+b.velocity.x*ahead,0,z+b.velocity.z*ahead);
               P.y=max(.023,at(P.x,P.z));
               leg.to.lerp(P,.38);
               leg.ground.lerpVectors(leg.prev,leg.to,smooth(u));leg.ground.y+=size*.135*sin(pi*u)*(1-b.repose)
            }else{
               if(leg.lifted)leg.ground.copy(leg.to);
               leg.lifted=false
            }
            const g=leg.ground;
            // Blend the world lock into a tucked resting pose. Keep a
            // swinging foot from freezing halfway up when travel halts.
            const lock=1-smooth(b.repose);
            const dx=mix((x-v.x)*.86,g.x-v.x,lock),dz=mix((z-v.z)*.86,g.z-v.z,lock);
            const lo=max(.021,mix(max(.023,at(x,z)),g.y,lock),b.ledge);
            F.set((cs*dx-sn*dz)/scale,(lo-v.y)/scale,(sn*dx+cs*dz)/scale);
            D.subVectors(F,H);
            const L1=reach*gait.upper,L2=reach*gait.lower;
            const d=sat(D.length(),abs(L1-L2)+.001,L1+L2-.002);
            D.normalize();F.copy(H).addScaledVector(D,d);
            B.set(fz*sign+fx*gait.knee,.24, -fx*sign+fz*gait.knee);
            B.addScaledVector(D,-D.dot(B)).normalize();
            const h=(L1*L1-L2*L2+d*d)/(2*d);
            K.copy(H).addScaledVector(D,h).addScaledVector(B,sqrt(max(0,L1*L1-h*h)));
            put(H,K,i*24);put(K,F,i*24+12)
         }
         return basis
      }
      return walk
   }

