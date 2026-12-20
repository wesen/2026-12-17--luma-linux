// Surface nets and field weights adapted from the supplied Alien creature lab.
// ---------- metaball skin: field + surface nets ----------
// A chain is a list of tapered segments. Inside one chain segments merge by max (no bulges at joints);
// chains add together, so limbs grow smooth fillets where they meet the torso.
const ISO=0.32,KR=1.78;
function segQ(p,s){ // returns [d2, t]
  const ax=s.b[0]-s.a[0],ay=s.b[1]-s.a[1],az=s.b[2]-s.a[2];
  const px=p[0]-s.a[0],py=p[1]-s.a[1],pz=p[2]-s.a[2];
  const L=ax*ax+ay*ay+az*az;let t=L>1e-9?(px*ax+py*ay+pz*az)/L:0;t=t<0?0:t>1?1:t;
  const dx=px-ax*t,dy=py-ay*t,dz=pz-az*t;return [dx*dx+dy*dy+dz*dz,t];
}
function skinField(chains,res){
  const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(const c of chains)for(const s of c.segs)for(const [p,r] of [[s.a,s.ra],[s.b,s.rb]])for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],p[k]-r*KR);mx[k]=Math.max(mx[k],p[k]+r*KR)}
  const h=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/res;
  for(let k=0;k<3;k++)mn[k]-=h*2;
  const d=[0,1,2].map(k=>Math.ceil((mx[k]-mn[k])/h)+4),[nx,ny,nz]=d,sy=nx,sz=nx*ny;
  const F=new Float32Array(nx*ny*nz),C=new Float32Array(nx*ny*nz);
  const box=(lo,hi)=>[0,1,2].map(k=>[Math.max(0,Math.floor((lo[k]-mn[k])/h)),Math.min(d[k]-1,Math.ceil((hi[k]-mn[k])/h))]);
  const p=[0,0,0];
  for(const c of chains){
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(const s of c.segs){const rr=Math.max(s.ra,s.rb)*KR;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],s.a[k]-rr,s.b[k]-rr);hi[k]=Math.max(hi[k],s.a[k]+rr,s.b[k]+rr)}}
    const B=box(lo,hi);
    for(let z=B[2][0];z<=B[2][1];z++)for(let y=B[1][0];y<=B[1][1];y++)C.fill(0,B[0][0]+y*sy+z*sz,B[0][1]+1+y*sy+z*sz);
    for(const s of c.segs){
      const rr=Math.max(s.ra,s.rb)*KR,sl=[0,1,2].map(k=>Math.min(s.a[k],s.b[k])-rr),sh=[0,1,2].map(k=>Math.max(s.a[k],s.b[k])+rr),b=box(sl,sh);
      for(let z=b[2][0];z<=b[2][1];z++){p[2]=mn[2]+z*h;for(let y=b[1][0];y<=b[1][1];y++){p[1]=mn[1]+y*h;for(let x=b[0][0];x<=b[0][1];x++){
        p[0]=mn[0]+x*h;const [d2,t]=segQ(p,s),Rr=(s.ra+(s.rb-s.ra)*t)*KR,R2=Rr*Rr;
        if(d2<R2){const q=1-d2/R2,v=q*q*q,i=x+y*sy+z*sz;if(v>C[i])C[i]=v}}}}
    }
    for(let z=B[2][0];z<=B[2][1];z++)for(let y=B[1][0];y<=B[1][1];y++)for(let x=B[0][0];x<=B[0][1];x++){const i=x+y*sy+z*sz;F[i]+=C[i]}
  }
  return {F,d,mn,h};
}
const EDGES=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
function surfaceNets({F,d,mn,h},T){
  const [nx,ny,nz]=d,sy=nx,sz=nx*ny,cell=new Int32Array(nx*ny*nz).fill(-1),pos=[],cv=new Float32Array(8);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const i=x+y*sy+z*sz;let m=0;
    for(let c=0;c<8;c++){const v=F[i+(c&1)+(c>>1&1)*sy+(c>>2&1)*sz]-T;cv[c]=v;if(v>0)m|=1<<c}
    if(m===0||m===255)continue;
    let ax=0,ay=0,az=0,n=0;
    for(const [a,b] of EDGES){const va=cv[a],vb=cv[b];if((va>0)!==(vb>0)){const t=va/(va-vb);
      ax+=(a&1)+t*((b&1)-(a&1));ay+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));az+=(a>>2&1)+t*((b>>2&1)-(a>>2&1));n++}}
    cell[i]=pos.length/3;pos.push(mn[0]+(x+ax/n)*h,mn[1]+(y+ay/n)*h,mn[2]+(z+az/n)*h);
  }
  const idx=[],st=[1,sy,sz];
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
    const i=x+y*sy+z*sz,in0=F[i]>T;
    for(let a=0;a<3;a++){
      if((F[i+st[a]]>T)===in0)continue;
      const sb=st[(a+1)%3],sc=st[(a+2)%3],c0=cell[i],c1=cell[i-sb],c2=cell[i-sb-sc],c3=cell[i-sc];
      if(c0<0||c1<0||c2<0||c3<0)continue;
      if(in0)idx.push(c0,c1,c2,c0,c2,c3);else idx.push(c0,c2,c1,c0,c3,c2);
    }
  }
  return {pos,idx};
}
function relaxNet(pos,idx,it){ // light Laplacian relax to soften the voxel steps
  const n=pos.length/3,acc=new Float32Array(n*3),cnt=new Uint16Array(n);
  for(let k=0;k<it;k++){
    acc.fill(0);cnt.fill(0);
    for(let i=0;i<idx.length;i+=3)for(let e=0;e<3;e++){const a=idx[i+e],b=idx[i+(e+1)%3];
      for(let c=0;c<3;c++){acc[a*3+c]+=pos[b*3+c];acc[b*3+c]+=pos[a*3+c]}cnt[a]++;cnt[b]++}
    for(let v=0;v<n;v++)if(cnt[v])for(let c=0;c<3;c++)pos[v*3+c]+=(acc[v*3+c]/cnt[v]-pos[v*3+c])*.5;
  }
}
// Auto-rig: each vertex is weighted to the bones whose segments generated the field around it.
function skinWeights(pos,chains,nb){
  const n=pos.length/3,si=new Uint16Array(n*4),sw=new Float32Array(n*4),acc=new Float32Array(nb),used=[],p=[0,0,0];
  const segs=[];for(const c of chains)for(const s of c.segs){const rr=Math.max(s.ra,s.rb)*KR;segs.push([s,[0,1,2].map(k=>Math.min(s.a[k],s.b[k])-rr),[0,1,2].map(k=>Math.max(s.a[k],s.b[k])+rr)])}
  const put=(b,w)=>{if(acc[b]===0)used.push(b);acc[b]+=w};
  for(let v=0;v<n;v++){
    p[0]=pos[v*3];p[1]=pos[v*3+1];p[2]=pos[v*3+2];used.length=0;
    let best=0,bd=1e9;
    for(const [s,lo,hi] of segs){
      if(p[0]<lo[0]||p[1]<lo[1]||p[2]<lo[2]||p[0]>hi[0]||p[1]>hi[1]||p[2]>hi[2])continue;
      const [d2,t]=segQ(p,s),Rr=(s.ra+(s.rb-s.ra)*t)*KR*1.15,R2=Rr*Rr;
      if(d2/R2<bd){bd=d2/R2;best=t<.5?s.bA:s.bB}
      if(d2<R2){const q=1-d2/R2,w=q*q*q;if(s.bA===s.bB)put(s.bA,w);else{put(s.bA,w*(1-t));put(s.bB,w*t)}}
    }
    used.sort((a,b)=>acc[b]-acc[a]);
    let tot=0;for(let k=0;k<4&&k<used.length;k++)tot+=acc[used[k]];
    if(tot<=0){si[v*4]=best;sw[v*4]=1}
    else for(let k=0;k<4&&k<used.length;k++){si[v*4+k]=used[k];sw[v*4+k]=acc[used[k]]/tot}
    for(const b of used)acc[b]=0;
  }
  return {si,sw};
}


// A smooth central skin following the generated branch graph. The root and
// the bases of its major daughters share a field, keeping the extremities
// separate so thin membranes and hairs do not alias onto the field grid.
function coreSkin(plan,rest,small){
  const m=rest.m,nodes=plan.nodes,root=nodes[0],w=root.w*(.57+.31*plan.rules[0].flat),L=root.len;
  const from=(i,t)=>[0,1,2].map(k=>m[i*12+k]+t*nodes[i].len*m[i*12+6+k]);
  const chains=[{segs:[{a:from(0,.04),b:from(0,.54),ra:w*.64,rb:w*1.04,bA:0,bB:0},
    {a:from(0,.54),b:from(0,.94),ra:w*1.04,rb:w*.61,bA:0,bB:0}]}];
  for(const i of root.children.slice(0,6)){
     const n=nodes[i];
     chains.push({segs:[{a:from(i,0),b:from(i,.56),ra:min(w*.61,n.w*1.21),rb:n.w*.68,bA:0,bB:i}]})
  }
  const surf=surfaceNets(skinField(chains,small?12:18),ISO);
  relaxNet(surf.pos,surf.idx,2);
  return {...surf,...skinWeights(surf.pos,chains,nodes.length)}
}
// Vertex binding in bone coordinates. The CPU deformer writes into the
// same dynamic buffers as the peripheral tissues.
function bindSkin(surface,offset,m,normal){
 const {pos,si,sw}=surface;
 const local=new Float32Array(si.length*6);
 for(let i=0;i<si.length;i++)if(sw[i]>0){
    const vi=(i>>2)*3,idx=12*si[i];
    for(let c=0;c<3;c++)for(let j=0;j<3;j++){
       const q=m[idx+3+c*3+j];
       local[i*6+c]+=q*(pos[vi+j]-m[idx+j]);
       local[i*6+c+3]+=q*normal[offset+vi+j]
    }
 }
 return (x,n,pose)=>{
   for(let i=0;i<pos.length/3;i++){
      const o=offset+i*3;
      for(let v=o;v<o+3;v++){x[v]=0;n[v]=0}
      for(let k=4*i;k<4*i+4&&sw[k]>0;k++){
         const b=si[k]*12,w=sw[k],a=k*6;
         for(let j=0;j<3;j++){
            x[o+j]+=w*(pose[b+j]+pose[b+3+j]*local[a]+pose[b+6+j]*local[a+1]+pose[b+9+j]*local[a+2]);
            n[o+j]+=w*(pose[b+3+j]*local[a+3]+pose[b+6+j]*local[a+4]+pose[b+9+j]*local[a+5])
         }
      }
   }
 }
}

