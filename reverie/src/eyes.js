 // Two pictures for two eyes, for the page in luma/. The world is drawn and
 // inked one eye at a time, which may take several refreshes. A finished pair
 // is then shown at every refresh, turned to where the head points by then.
 const scene=world,eyes=(()=>{
   const near=.3,far=230,plane=4,margin=1.12,diagonal=52*pi/180;
   const cams=[camera.clone(),camera.clone()],under=camera.clone(),flip=new T.Matrix4().makeScale(1,-1,1);
   for(const c of [...cams,under])c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;
   const raw=target(1,1),one=vec(1,1,1),step=new T.Matrix4();
   const pairs=[0,1].map(()=>({turn:new T.Quaternion(),ready:false,
     sides:[0,1].map(()=>({page:target(1,1,false),lens:new T.Matrix4()}))}));
   let [shown,next]=pairs;
   const leafU={...U,colors:uni(raw.texture),depths:uni(raw.depthTexture),nearFar:uni(new T.Vector2(near,far)),texel:uni(new T.Vector2())};
   const flat=`varying vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`,sheet=new T.PlaneGeometry(2,2);
   // The laptop version adds grain, dots and dark corners here. Fixed to the
   // screen, they would differ between the eyes, so this one leaves them out.
   const leafMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:leafU,vertexShader:flat,fragmentShader:common+inkLines+`
     varying vec2 xy;uniform vec2 texel;
     void main(){
       vec4 base=texture2D(colors,xy);
       gl_FragColor=vec4(graded(ink>.05?inked(base.rgb,xy,texel,linearD(xy),base.a):base.rgb),1.);
     }`});
   const showU={page:uni(null),turned:uni(new T.Matrix3()),rim:uni(new T.Vector2())};
   const showMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:showU,vertexShader:flat,fragmentShader:`
     varying vec2 xy;uniform sampler2D page;uniform highp mat3 turned;uniform vec2 rim;
     void main(){vec3 at=turned*vec3(xy,1.);gl_FragColor=vec4(texture2D(page,clamp(at.xy/at.z,rim,1.-rim)).rgb,1.);}`});
   const leaf=new T.Scene(),glass=new T.Scene();leaf.add(new T.Mesh(sheet,leafMat));glass.add(new T.Mesh(sheet,showMat));

   // view: {width, height} of one eye on the display, the pupil distance in
   // metres, and the wearer's saved shift in pixels.
   function lens(out,i,view,wider=1){
     const aspect=view.width/view.height,tall=Math.tan(diagonal/2)/hypot(aspect,1),wide=tall*aspect,side=i?1:-1;
     out.makePerspective(-wide*near,wide*near,tall*near,-tall*near,near,far);
     const e=out.elements;
     e[8]=-side*view.ipd/2/plane/wide+side*2*(view.x??0)/view.width;e[9]=side*2*(view.y??0)/view.height;
     for(const k of [0,5,8,9])e[k]/=wider;
     return out
   }
   // Uses the same moment for both eyes. frame: {settings, time, body, head:
   // {position, quaternion}, view, scale}. Eye 0 also moves everything alive.
   function world(i,frame){
     const {settings:s,head,view,scale}=frame,{page,lens:P}=next.sides[i],c=cams[i];
     const w=round(view.width*margin*scale),h=round(view.height*margin*scale);
     if(i===0){
       U.clock.value=frame.time;U.wind.value=s.wind;U.drift.value=s.trip;U.ink.value=s.style==='soft'?0:1;U.count.value=s.fireflies;
       U.room.value=s.room??0;
       castSun(frame.body.x,frame.body.z);
       for(const move of motion)move(frame.time,head.position);
       next.turn.copy(head.quaternion)
     }
     for(const t of [raw,page])t.setSize(w,h);
     const k=min(.51,812/w);lake.setSize(max(48,round(w*k)),max(48,round(h*k)));
     // Motes were sized for the laptop's view, which is about 1.6 times taller.
     U.screenRes.value.set(w,h*1.6);const line=s.line??1;leafU.texel.value.set(line/w,line/h); // in whole points of this picture
     c.matrixWorld.compose(head.position,head.quaternion,one).multiply(step.makeTranslation((i?1:-1)*view.ipd/2,0,0));
     c.matrixWorldInverse.copy(c.matrixWorld).invert();
     c.projectionMatrix.copy(lens(P,i,view,margin));c.projectionMatrixInverse.copy(P).invert();
     frustum.setFromProjectionMatrix(vp.multiplyMatrices(P,c.matrixWorldInverse));
     if(head.position.y>0&&viewers.some(m=>frustum.intersectsObject(m))){
       under.matrixWorld.copy(flip).multiply(c.matrixWorld).multiply(flip);under.matrixWorldInverse.copy(under.matrixWorld).invert();
       under.projectionMatrix.copy(P);under.projectionMatrixInverse.copy(c.projectionMatrixInverse);
       // Seen from below, up is down, and so is the wearer's vertical shift.
       under.projectionMatrix.elements[9]*=-1;under.projectionMatrixInverse.copy(under.projectionMatrix).invert();
       waterU.reflectVP.value.multiplyMatrices(under.projectionMatrix,under.matrixWorldInverse);
       U.mirrorPass.value=1;waters.visible=pollen.visible=false;R.setRenderTarget(lake);R.render(scene,under);
       U.mirrorPass.value=0;waters.visible=pollen.visible=true
     }
     R.setRenderTarget(raw);R.render(scene,c);
     R.setRenderTarget(page);R.render(leaf,flatCamera);R.setRenderTarget(null);
     if(i===1){next.ready=true;[shown,next]=[next,shown]}
   }
   // Takes a point on the display to the same direction in the finished picture.
   const now=new T.Matrix4(),D=new T.Matrix4(),q=new T.Quaternion(),A=new T.Matrix3(),B=new T.Matrix3();
   function turned(out,display,drawn,then,quaternion){
     const p=display.elements,o=drawn.elements,d=D.makeRotationFromQuaternion(q.copy(then).invert().multiply(quaternion)).elements;
     A.set(2/p[0],0,(p[8]-1)/p[0], 0,2/p[5],(p[9]-1)/p[5], 0,0,-1);
     B.set(o[0]/2,0,(o[8]-1)/2, 0,o[5]/2,(o[9]-1)/2, 0,0,-1);
     return out.set(d[0],d[4],d[8],d[1],d[5],d[9],d[2],d[6],d[10]).premultiply(B).multiply(A)
   }
   function show(quaternion,view,both=true){
     const {width:w,height:h}=view,n=both?2:1;
     if(canvas.width!==w*n||canvas.height!==h)R.setSize(w*n,h,false);
     R.setRenderTarget(null);
     if(!shown.ready){R.setClearColor(0,1);R.clear();return}
     R.setScissorTest(true);
     for(let i=0;i<n;i++){
       const {page,lens:P}=shown.sides[i];
       turned(showU.turned.value,lens(now,i,view),P,shown.turn,quaternion);
       showU.page.value=page.texture;showU.rim.value.set(.5/page.width,.5/page.height);
       R.setScissor(i*w,0,w,h);R.setViewport(i*w,0,w,h);R.render(glass,flatCamera)
     }
     R.setScissorTest(false);R.setViewport(0,0,w*n,h)
   }
   // Lists the tiles missing around the body, without building any.
   function plan(s,body){
     gentle=true;travel=s.travel??1;tempo=s.tempo??.31;
     if(theme.seed!==s.seed||theme.growth!==s.growth||geo?.stamp!==landKey(s)){resetLand(s);for(const p of pairs)p.ready=false}
     if(hypot(focusX-body.x,focusZ-body.z)>2.25)schedule(s,body.x,body.z);
     climate(geo.at(body.x,body.z))
   }
   function tile(s){if(pending.length){addCell(pending.shift(),s);refresh(focusX,focusZ);if(!pending.length)shadowX=Infinity}return pending.length}
   return {plan,tile,world,show,lens,turned,margin,
     get waiting(){return pending.length},get bare(){return !!pending.length&&pending[0].priority<.75},get ready(){return shown.ready}}
 })();
