
// Growth is animated down the actual branch hierarchy. Each bud has its
// own emergence time. A child inherits its parent's moving attachment.
   function tendril(x,y,z,H,phase){
      const root=new T.Group();group.add(root);root.position.set(x,y,z);
      const twigs=[],flowers=[];
      let u=root;
      const pink=pick([p.flower,p.petal,p.straw,'#fd9073']);
      const a=rnd(0,TAU),N=10;
      for(let j=0;j<N;j++){
         const t=j/N,L=H/N,w=H*.039*(1-.79*t),m=new T.Group();u.add(m);
         m.position.y=j?L:0;
         tube([[0,-.02,0,w],[.013,L*.77,0,w*.97],[0,L,0,w*.92]],p.mint,p.deep,2,7,2,.05);
         for(let k=0;k<2;k++)orb(k?.7*w:-w,L*.71,0,.041,.088,.053,p.straw,p.red,7,6,4,.06);
         pinPattern(flush(m,'Pith'),1,()=>j);
         twigs.push({m,t,L,w});
         if((j>0&&j%2===0)||j===N-1){
            const tip=j===N-1,n=tip?13:8,size=H*(tip?.18:.102);
            const head=new T.Group();m.add(head);head.position.y=L;
            for(let k=0;k<n;k++){
               let q=k*TAU/n;
               blade(0,0,0,q,size*(.52+.27*cos(3*q)),size*.89,size*.21,k%3?pink:p.wood,p.wine,7,0,8,.46);
               let v=size*rnd(.56,1.14),b=cos(q)*size*.21,c=sin(q)*size*.21;
               cane(0,0,0,b,v,c,.012,.005,p.straw,p.stain,7,4);
               orb(b,v,c,size*.041,size*.091,size*.041,p.light,p.petal,3,6,4)
            }
            pinPattern(flush(head,'Calyx'));flowers.push({head,t,spin:a+2.4*j,tip})
         }
         u=m
      }
      movers.push(t=>{
         const wave=.5+.5*sin(.407*t+phase);
         for(let {m,t:q,L,w} of twigs){
            const f=smooth((wave*.67+.69-q*.86)*2.2);
            m.scale.set(.79+.21*f,.76+.24*f,.79+.21*f);
            m.rotation.set(.11*sin(5*q+a+t*.6),0,.09*cos(t*.52+q*4)-.17*(1-f)+.057*sin(a+q*2.1))
         }
         for(let {head,t:q,spin,tip} of flowers){
            const f=smooth((wave-.25*q)*1.56);
            head.scale.set(.08+.92*f,.26+.7*f,.08+.92*f);
            head.rotation.set(0,spin+.19*t,tip?0:-1.24+.53*cos(t*.54+spin),'YXZ')
         }
      })
   }
   function penFern(x,y,z,h,shade=0){
      let base=rnd(0,TAU),col=[p.mint,p.moss,p.turf,p.under][shade],lo=shade<2?p.under:p.deep;
      for(let i=0;i<5;i++){
         let a=base+i*2.399,A=cos(a),B=sin(a),H=h*rnd(.49,1.19),L=h*rnd(.25,.75);
         tube([[x,y-.041,z,.014*h],[x+A*.36*L,y+H*.67,z+B*.36*L,.011*h],[x+A*L,y+H,z+B*L,.003*h]],col,lo,2,4,2,.04,.05);
         for(let j=0;j<9;j++){
            const f=(j+1)*.096,h0=f*(1.48-.48*f)*H,d=L*f*(.46+.54*f),w=(1.23-f)*h*.168;
            for(let sign of [-1,1])blade(x+A*d,y+h0,z+B*d,a+sign*1.17,w*.58,w,w*.207,j<4?lo:col,p.deep,0,.072,2,.38)
         }
      }
   }
   function haven(){
      reset(108);const realm=geo.law.realm,glade=realm===0,bloom=realm===1;
      if(glade||bloom){
         arch([[-9,-2,.4,1.86],[-8,2.2,.5,1.68],[-6.15,5.31,.49,1.24],[-2.62,7.61,-.82,1.11],[1.23,8.27,-.6,1.16],[5.81,5.88,.3,1.08],[7.41,3,.84,1.38],[8.79,-2,1.4,2.36]],4);
         arch([[-16,-2,-5,1.83],[-10,4.36,-6,1.18],[-5,3.56,-8,.87],[3,2,-10,.89],[10,4,-12,1],[16,1,-12,1.45]],14);
         for(let i=0;i<12;i++){
           const sign=i%2?1:-1,x=sign*rnd(2.7,6.5),z=rnd(2.35,6),y=rnd(5.9,8.7)-.18*abs(x),l=rnd(.81,3.81);
           tube([[x,y+.56,z,.036],[x+.14*sign,y-l*.75,z-.15,.032],[x+.53*sign,y-l,z-.22,.019],[x+.92*sign,y-.87*l,z-.27,.027],[x+1.26*sign,y+.91,z-.74,.062]],p.bark,p.ink,5,5,4,.061,.12);
           if(i%3)for(let k=1;k<9;k++)blade(x+.11*sign,y-.098*k*l,z-.12,k%2?0:pi,-.29,.27,.09,p.under,p.deep,0,.15,5)
         }
         flush(group,'Vine canopy');
         if(glade){
           for(let [x,z,w,h,lean] of [[-5.31,-1.6,.62,3.7,-.04],[-2.62,1.06,.83,3.24,-.086],[-1.11,.75,.53,1.87,.01],[1.53,.02,.83,4.32,-.072],[3.39,-1.62,.7,2.72,.063],[3.73,1.65,.36,1.6,-.04],[-6.2,3.58,.39,2.4,.04],[6.65,.22,.42,4.7,-.033]]){
              menhir(x,at(x,z)-.1,z,w,h,lean)
           }
           flush(group,'The choir');
         }else{
           for(let k=0;k<10;k++){
              const a=2.4*k,d=k?sqrt(k)*1.26:.14,x=d*cos(a),z=d*sin(a);
              tendril(x,at(x,z),z,k?rnd(2.46,5.15):6.66,k*.72)
           }
           for(let j=0;j<126;j++){
             const a=j*2.4,d=rnd(1,7.56);
             if(at(d*cos(a),d*sin(a))<0)lotus(d*cos(a),.016,d*sin(a),rnd(.15,.55))
           }
           flush()
         }
         for(let side of [-1,1]){
            for(let k=0;k<3;k++){
               let x=side*(4.27+.46*k),z=6.42+k*.8,y=at(x,z);
               agave(x,y,z,2.05+.28*k,3,20);plume(x-side*.83,y,z,rnd(1.87,2.94),3);
               spores(x-side*.72,y,z,rnd(.41,.68),3)
            }
            for(let k=0;k<24;k++){
               let x=side*rnd(2.7,6.1),z=rnd(8,10.2),y=4.08+(.9*sin(k*1.27));
               for(let i=0;i<6;i++)blade(x,y,z,i*2.4,-rnd(.2,1.2),rnd(.32,1.16),.18,p.deep,p.ink,0,.16,5,.2)
            }
         }
         flush(group,'Near bank');
         for(let k=0;k<117*g+45;k++){
           const a=2.4*k,d=rnd(4.31,16.4),x=d*cos(a),z=d*sin(a),y=at(x,z);
           if(z>0&&abs(x)<.52*z+.85)continue;
           if(k%5===0&&z<.37)menhir(x,y,z,rnd(.41,.92),rnd(2.9,6.1),rnd(-.13,.13));
           else if(k%2===0)mound(x,y,z,rnd(.61,1.93),k%4);
           else agave(x,y,z,rnd(.91,2.85),k%4,10)
         }
         flush(group,'The far wall');
         for(let k=0;k<67*g+34;k++){
            let x=rnd(-6.1,6.1),z=rnd(-1.8,8.81),y=at(x,z);
            if((abs(x)<1.1&&z>2.1)||y<-.04)continue;
            if(k%3===0)penFern(x,y,z,rnd(.51,1.11),k%3);
            else if(k%6===1)spores(x,y,z,rnd(.21,.66),4);
            else agave(x,y,z,rnd(.22,1.05),k%4,10)
         }
         flush(group,'Glade ferns');
         if(glade){reset(3201);for(let k=0;k<24;k++){const x=(k%2?1:-1)*rnd(.83,4.1),z=rnd(3.1,9.4);penFern(x,at(x,z),z,rnd(.54,1.13),k%4)}flush(group,'Ostrich ferns')}
         for(let k=0;k<34;k++){
            let a=k*2.4,d=rnd(16.3,27.71),x=d*cos(a),z=d*sin(a);
            if(k%2)weatherTree(x,at(x,z),z,rnd(5.5,14.8),a);
            else taper(x,at(x,z),z,rnd(6,15),rnd(1.51,4.1))
         }
      }else{
         monument();
         if(realm===5)for(let j=0;j<4;j++){
            let x=j%2?-6:6,z=j<2?3:-5;willow(x,at(x,z),z,6.52+j*.45)
         }
         for(let k=0;k<151*g+65;k++){
            let a=k*2.399,d=rnd(2.74,18),x=cos(a)*d,z=sin(a)*d,y=at(x,z);
            if(z>0&&abs(x)<.3*z+1.4)continue;
            let h=rnd(.52,2.39)*min(1,d/6);
            if(id===6&&k%2===1)fanCoral(x,y,z,h*1.49,a);
            else if((ice||dune)&&k%6===0)shards(x,y,z,h*1.7,3);
            else if(night&&k%4===0)longReed(x,y,z,h*1.41,4);
            else if(k%5===0)plume(x,y,z,h,3);
            else if(k%7===1)spores(x,y,z,h*.56,4);
            else if(k%3)mound(x,y,z,h*.71,k%4);
            else agave(x,y,z,h,k%4,9);
         }
      }
      flush(group,'Overstory');
      for(let k=0;k<982*g+156;k++){
         let x=rnd(-15,15),z=rnd(-12,16),y=at(x,z);
         if(y<-.06||abs(x+.73*sin(z*.63))<.7&&z>2)continue;
         const h=rnd(.16,.5);
         for(let j=0;j<4;j++)blade(x,y-.034,z,k+j*2.4,h*rnd(.5,1.41),h*.82,.112*h,j%2?p.lawn:p.turf,p.deep,0,.17,3,.043)
      }
      flush(group,'Ground carpet')
   }

