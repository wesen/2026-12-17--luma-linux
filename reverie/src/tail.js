

   switch(rec.type){
     case 'ground':soil();break;
     case 'groves':woodland();break;
     case 'home':
       if(geo.law.realm!==2){haven();sporesInAir();break}
       ground();bridges();flora();grasses();tree(-.72,-.51,1,g,0);
       antenna(1.64,.28,.21,1.34);flush(group,'Listening stems');arbor();sporesInAir();lichen();gliders();
       break;
     case 'sanctum':monument();break;
     case 'life':
       understory();sporesInAir();rec.living=new T.Group();group.add(rec.living);group=rec.living;
       creatures();break
   }
   flush()
 }
 function floorY(x,z){
   let y=floorAt(x,z);
   for(let a of steps)if(((x-a.x)/a.w)**2+((z-a.z)/a.d)**2<1)y=max(y,a.y);
   return max(-.13,y)
 }
 function constrain(a,b,eye){
    let x=a,z=b;
    for(let i=0;i<3;i++)for(let o of solid){
       if(eye<o.base-.13||eye>o.top+1.4)continue;
       let dx=x-o.x,dz=z-o.z,r=o.r+.22,ds=dx*dx+dz*dz;
       if(ds<r*r){let d=sqrt(ds);x=o.x+r*(d?dx/d:1);z=o.z+r*(d?dz/d:0)}
    }
    return [x,z]
 }

 // Print the very same posed skin to an offscreen plate with the world ink
 // shader. The field journal keeps only an encoded thumbnail, never a mesh.
 function portrait(mesh,w=228,h=180){
    const stage=new T.Scene(),cam=camera.clone(),specimen=new T.Mesh(mesh.geometry,mat);
    const res=U.screenRes.value.clone(),nib=postU.nib.value,tilt=-.21;
    const old=R.getRenderTarget(),plate=target(w,h),page=target(w,h,false);
    try{
       stage.background=new T.Color().setRGB(.88,.853,.714);
       specimen.rotation.set(tilt,1.96,.035,'YXZ');stage.add(specimen);specimen.updateMatrix();
       const p=specimen.geometry.attributes.position,bb=new T.Box3(),q=vec();
       for(let j=0;j<p.count;j++)bb.expandByPoint(q.fromBufferAttribute(p,j).applyMatrix4(specimen.matrix));
       const size=bb.getSize(vec()),center=bb.getCenter(vec()),radius=max(size.x*h/w,size.y)*.564;
       specimen.position.copy(center).multiplyScalar(-1);
       cam.position.set(0,0,6.6*radius+size.z*.48);cam.rotation.set(0,0,0);
       cam.fov=17.24;cam.aspect=w/h;cam.zoom=1;cam.updateProjectionMatrix();
       U.screenRes.value.set(w,h);postU.nib.value=.766;
       R.setRenderTarget(plate);R.render(stage,cam);
       postU.colors.value=plate.texture;postU.depths.value=plate.depthTexture;
       R.setRenderTarget(page);R.render(post,flatCamera);
       const rgba=new Uint8Array(w*h*4);R.readRenderTargetPixels(page,0,0,w,h,rgba);
       const out=surface(w,h),ctx=out.getContext('2d'),im=ctx.createImageData(w,h);
       for(let j=0;j<h;j++)im.data.set(rgba.subarray(j*w*4,(j+1)*w*4),(h-1-j)*w*4);
       ctx.putImageData(im,0,0);return out.toDataURL('image/jpeg',.8)
    }finally{
       U.screenRes.value.copy(res);postU.nib.value=nib;
       postU.colors.value=main.texture;postU.depths.value=main.depthTexture;
       R.setRenderTarget(old);plate.dispose();page.dispose()
    }
 }


// Live anatomical plate uses the same simulated body and ink pass. Its
// independent camera is useful even when the animal is concealed in grass.
 const pageScene=new T.Scene(),observer=camera.clone(),model=new T.Mesh(undefined,mat);
 pageScene.add(model);model.frustumCulled=false;
 pageScene.background=new T.Color().setRGB(.881,.868,.749);
 let tracked=null,viewRadius=1,center=vec(),goalCenter=vec(),probeBox=new T.Box3(),point=vec();
 function plate(s,t,pose,w,h,site,orbit){
    if(canvas.width!==w||canvas.height!==h)R.setSize(w,h,false);
    main.setSize(w,h);U.screenRes.value.set(w,h);U.clock.value=t;
    U.drift.value=s.trip;U.wind.value=s.wind;U.ink.value=s.style==='soft'?0:1;postU.nib.value=sat(h/850,.82,1.8);
    climate(geo.at(site.homeX,site.homeZ));castSun(pose.x,pose.z);
    site.tick(t,pose);
    const b=site.members[orbit.member??0],p=b.plan,g=b.rig.mesh.geometry;
    model.geometry=g;model.rotation.set(orbit.pitch,orbit.angle,.033,'YXZ');
    model.position.set(0,0,0);model.updateMatrix();probeBox.makeEmpty();
    const a=g.attributes.position;
    for(let i=0;i<a.count;i+=2)probeBox.expandByPoint(point.fromBufferAttribute(a,i).applyMatrix4(model.matrix));
    probeBox.getCenter(goalCenter);const ext=probeBox.getSize(point);
    const radius=max(ext.x*h/w,ext.y)*.612+.013;
    const fresh=tracked!==g;tracked=g;
    viewRadius=mix(viewRadius,radius,fresh?1:.106);
    center.lerp(goalCenter,fresh?1:.19);model.position.copy(center).negate();
    observer.fov=19;observer.zoom=s.zoom;observer.aspect=w/h;
    observer.position.set(0,0,6.03*viewRadius+ext.z*.54);observer.rotation.set(0,0,0);observer.updateProjectionMatrix();
    R.setRenderTarget(main);R.render(pageScene,observer);
    R.setRenderTarget(null);R.render(post,flatCamera)
 }

 function replaceLife(s,i,j){
    const key='life/'+i+'/'+j,cell=cells.get(key);
    if(!cell)return;
    const {type,seed,x,z,id,reach,radius,d,priority}=cell;
    discard(cell);cells.delete(key);
    addCell({i,j,key,type,seed,x,z,id,reach,radius,d,priority},s);
    refresh(s.x,s.z)
 }

/*__EYES__*/
 return {eyes,replaceLife,plate,portrait,draw,ensure,floorY,constrain,world,camera,renderer:R,restore:()=>{theme.seed=-1},
    region, get geography(){return geo},get sightings(){return animals},get loading(){return pending.length>0},
    get stats(){return {tiles:cells.size,nearby:animals.length,objects:solid.length}}
 };
}

