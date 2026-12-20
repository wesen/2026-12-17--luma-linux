function geography(seed,spec={}){
  const law={...baseLaw};
  for(const k in law)law[k]=spec[k]??law[k];
  const {tide,relief,realm}=law,origin=lands[realm].kind;
  const spacing=62,band=19,sites=new Map(),routes=new Map(),round=Math.round;
  const hash=(i,j,k=0)=>{
    let h=(seed|0)^Math.imul(i,0x3c6ef35f)^Math.imul(j,0x9e3779b9)^Math.imul(k,0x27d4eb2d);
    h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
    return (h^(h>>>16))>>>0
  };
  const key=(i,j)=>i+j*4194304;
  const start=[2,3,5,1,0,6,7,4,2];
  if(seed!==42){
      const climateRng=random(hash(24,18,73)),dirs=[0,1,2,3,5,6,7,8];
      for(let i=7;i>0;i--){let u=dirs[i],v=dirs[floor(climateRng()*(i+1))];[start[u],start[v]]=[start[v],start[u]]}
  }
  if(origin!==0){const k=start.indexOf(origin);start[k]=0;start[4]=origin}
  const a=hash(4,5)*1e-8,b=hash(3,7)*1e-8;
  function site(i,j){
    let id=key(i,j),o=sites.get(id);if(o)return o;
    let h=hash(i,j),r=random(h),x=i*spacing+(r()-.5)*21,z=j*spacing+(r()-.5)*21;
    let kind=floor(r()*8);
    if(abs(i)<=1&&abs(j)<=1)kind=start[4+i+3*j];
    if(!i&&!j){x=z=0;h=seed>>>0}
    o={i,j,key:id,x,z,kind,seed:h,base:.34+r()*.85,twist:r()*6.28};
    if(sites.size>1024)sites.clear();sites.set(id,o);return o
  }
  function route(i,j,dx,dz){
    let k=key(i,j)*2+dx,q=routes.get(k);if(q)return q;
    let u=site(i,j),v=site(i+dx,j+dz),px=v.x-u.x,pz=v.z-u.z,d=hypot(px,pz);
    const bend=(hash(i,j,dx+55)/4294967296-.5)*12;
    q={x:u.x,z:u.z,dx:px/d,dz:pz/d,d,bend};
    if(routes.size>2048)routes.clear();routes.set(k,q);return q
  }
  function routeDist(x,z,line){
    const dx=x-line.x,dz=z-line.z,t=(dx*line.dx+dz*line.dz)/line.d;
    if(t<-.06||t>1.06)return 99;
    return abs(dx*line.dz-dz*line.dx-line.bend*sin(Math.PI*t)-1.3*sin(3*Math.PI*t))
  }
  function track(x,z){
    const i=round(x/spacing),j=round(z/spacing);
    return min(routeDist(x,z,route(i,j,1,0)),routeDist(x,z,route(i-1,j,1,0)),
       routeDist(x,z,route(i,j,0,1)),routeDist(x,z,route(i,j-1,0,1)))
  }
  const col=palettes.map((p,i)=>{
    const c=k=>{const v=parseInt(p[k].slice(1),16);return [(v>>16)/255,((v>>8)&255)/255,(v&255)/255]};
    return {light:c(i===1?'moss':i===5?'stone':i===7?'lawn':'turf'),dark:c(i===1?'red':i===5?'cliff':'deep'),water:c('water'),sand:c(i===5?'foam':'stone'),foam:c('foam')}
  });
  function at(x,z){
    // A warped Voronoi field. Neighbours contribute continuously on either side
    // of each watershed, including the triple junctions.
    const wx=x+3.3*sin(.091*z+a)+1.67*cos(.17*x+.13*z+b);
    const wz=z+4.2*sin(.078*x+b)+1.94*cos(.16*z-.082*x+a);
    const i=round(wx/spacing),j=round(wz/spacing);
    let nearest,dist=Infinity;
    const list=[],ds=[];
    for(let v=j-1;v<=j+1;v++)for(let u=i-1;u<=i+1;u++){
      let o=site(u,v),rx=wx-o.x,rz=wz-o.z,D=rx*rx+rz*rz;
      if(D<dist){dist=D;nearest=o}
      if(D<5950){list.push(o);ds.push(sqrt(D))}
    }
    const totalD=sqrt(dist),wt=[0,0,0,0,0,0,0,0];
    let s=0;
    for(let m=0;m<ds.length;m++){
      const k=smooth(1-(ds[m]-totalD)/band);
      if(k>0){s+=k;wt[list[m].kind]+=k}
    }
    for(let n=0;n<8;n++)wt[n]/=s;
    const d=hypot(x-nearest.x,z-nearest.z),tr=track(x,z);
    let c=sin(.099*x+.057*z+a)+.61*cos(.173*z-.058*x+b)+.49*sin(.237*x+.21*z+a);
    let wide=sin(x*.049+cos(z*.093)+b)*cos(.063*z+a);
    const micro=.21*sin(.56*x-.09*z+b)*sin(.39*z+a)+.103*cos(.71*z-.34*x);
    let y=1.08+1.38*wide+.74*c+micro;
    y+=wt[1]*(1.74+.98*sin(.44*x+.22*z+sin(z*.14)))+wt[2]*(1.26+min(1,max(c*.91,0))*2.04);
    y+=wt[3]*.37+wt[4]*(-1.6-.81*wide)+wt[5]*(1.03+.48*cos(z*.49-.18*x))+wt[6]*(-1.04+.17*sin(.53*x))+wt[7]*1.01;
    y=.81+(y-.81)*relief-tide;
    const trail=1-smooth((tr-.63)/1.31);
    y=mix(y, max(.172,y*.69+.38), (1-smooth((tr-.76)/2.5))*.89);
    if(nearest.key!==0)y=mix(nearest.base+.061*micro,y,smooth((d-4.3)/9.1));
    const homeD=hypot(x,z);
    if(homeD<23.2&&realm!==2){
       const r=hypot(x,z),meadow=realm===0,marsh=origin===4||origin===6;
       const basin=realm===1||marsh;
       const f=.5+.28*sin(.39*x+.19*z+a)+.18*cos(.51*z-.29*x);
       let h=meadow?.088+.14*f+.31*smooth((r-6.6)/6)*f:basin?-.32+.74*smooth((r-5.6-f*2.3)/4):.12+(.41+.38*relief)*f;
       h+=(meadow?.49:1)*smooth((r-6.4)/8)*(micro+.48*sin(.43*x+z*.07)*cos(z*.31)*relief);
       h-=tide*(.21+.67*smooth((r-5)/14));
       y=mix(h,y,smooth((r-14)/9.2))
    }else if(homeD<23.2){
       const k=sin(x*.37+seed*.1)*.46+sin(z*.47+x*.24)*.38+.26*cos(z*.82-.31*x)+.19*sin(z*.97+x*.73);
       const ridge=.14+(.04+.59*smooth((homeD-9)/9))*k+1.91*Math.exp(-((z-17)**2*.042+x*x*.033))+.79*(.5+.5*sin(x*.66+z*.21))*smooth((homeD-14)/10);
       const a0=Math.atan2(x,z),shore=homeD+.19*sin(a0*6+.4)+.14*cos(a0*11-.4)+.082*sin(a0*19);
       y=mix(-.26+(.26+ridge)*smooth((shore-7.46)/.76),y,smooth((homeD-17.68)/5.52))
    }
    return {x,z,y,o:nearest,kind:nearest.kind,d,w:wt,trail:trail*smooth((homeD-10)/8),track:tr}
  }
  function color(w,k){
    let a=[0,0,0];
    for(let n=0;n<8;n++)if(w[n]>0){
       let v=col[n][k];for(let l=0;l<3;l++)a[l]+=v[l]*w[n]
    }return a
  }
  function near(x,z,r){
    const list=[];
    for(let j=round(z/spacing)-r;j<=round(z/spacing)+r;j++)for(let i=round(x/spacing)-r;i<=round(x/spacing)+r;i++)list.push(site(i,j));
    return list.sort((u,v)=>((u.x-x)**2+(u.z-z)**2)-((v.x-x)**2+(v.z-z)**2))
  }
  function find(x,z,id){return near(x,z,4).find(v=>v.kind===id)||near(x,z,9).find(v=>v.kind===id)}
  return {seed,law,stamp:landKey({seed,...law}),at,site,near,find,hash,track,color,spacing}
}



