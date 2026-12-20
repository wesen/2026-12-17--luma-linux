function createReverieEngine(T,canvas,context){
 const R=new T.WebGLRenderer({canvas,context,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 R.setPixelRatio(1);R.sortObjects=true;
 const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), v=a=>vec(a[0],a[1],a[2]),up=vec(0,1,0),pi=Math.PI,
 {abs,sin,cos,max,min,floor,round,hypot,exp,sqrt,pow}=Math,TAU=pi*2;
 const rgb=c=>{const n=parseInt(c.slice(1),16);return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255]};
 const tint=c=>vec(...rgb(c)),uni=value=>({value});
 const camera=new T.PerspectiveCamera(51,1,.044,230);camera.rotation.order='YXZ';
 const mirrored=camera.clone(),lightCam=new T.OrthographicCamera(-33,33,33,-33,.5,146);
 lightCam.position.set(22,63,-21);lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld();
 function target(w,h,depth=true){
   const t=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:false,generateMipmaps:false});
   if(depth){t.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);t.depthTexture.minFilter=t.depthTexture.magFilter=T.NearestFilter}
   return t
 }
 const handheld=!!globalThis.matchMedia?.("(any-pointer:coarse)").matches;
 const shadowSize=handheld?1024:2048;
 const lightMap=target(shadowSize,shadowSize),main=target(1,1),lake=target(1,1,false);
 const U={room:uni(0),dew:uni(0),biota:uni(new T.Vector4()),clock:uni(0),wind:uni(.35),ink:uni(1),drift:uni(0),mood:uni(0),count:uni(500),
    mirrorPass:uni(0),shadowD:uni(lightMap.depthTexture),sunVP:uni(new T.Matrix4().multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)),
    screenRes:uni(new T.Vector2(1,1)),nearFar:uni(new T.Vector2(camera.near,camera.far))};
 for(const k of Object.keys(palettes[0]))if(k!=='name')U['c_'+k]=uni(vec());
 const common=`
 uniform float dew,clock,wind,ink,mood,drift,mirrorPass,room;uniform vec4 biota;
 uniform vec3 c_sky,c_haze,c_sun,c_far,c_cliff,c_range,c_ridge,c_dark,c_ink,c_bark,c_barkHi,c_lawn,c_turf,c_under,c_deep,c_moss,c_mint,c_water,c_foam,c_stone,c_slate,c_wood,c_stain,c_petal,c_flower,c_red,c_wine,c_straw,c_light;
 uniform vec2 screenRes;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float haze(float d){d+=dew*max(d-6.,0.)*2.04;return clamp((1.-exp(-.00036*pow(max(d-14.,0.),2.)))+.16*smoothstep(10.,37.,d)+.15*smoothstep(56.,76.,d),0.,1.);}
 vec3 air(vec3 c,vec3 p){
    vec3 ray=p-cameraPosition;float d=length(ray),f=haze(d);
    // On see-through glasses black is clear. Only what stands near is kept.
    vec3 bare=c*(1.-smoothstep(7.,18.,d));
    vec3 fog=mix(c_cliff,c_haze,smoothstep(22.,83.,d)*.98);
    fog=mix(fog,c_haze,.32*dew);vec3 dir=ray/max(.001,d);
    float sun=pow(max(0.,dot(dir,normalize(vec3(.17,.203,-1.)))),12.);
    float shaft=sin((p.x-.49*p.y+.24*p.z)*1.3)+sin((p.x-.49*p.y+.24*p.z)*.51);
    c=mix(c,fog,f);
    float warm=(1.-.82*biota.y)*(.20+.12*smoothstep(.89,1.24,shaft)+.048*smoothstep(1.14,1.21,shaft));
    c=mix(c,c_sun,warm*sun*smoothstep(3.,29.,d)*smoothstep(.0,8.,p.y));
    c=mix(c,mix(c_haze,c_sky,smoothstep(-.064,.51,dir.y)),smoothstep(63.,84.,d));
    return mix(c,bare,room);
 }
 `;
 const vertex=common+`
 attribute vec3 albedo,shade;
 attribute vec4 data,pattern;
 varying vec3 vN,vP,vA,vB,vMark;
 varying vec4 vTags;
 void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    // Taken before the wind bends anything, so markings sway with a plant.
    vMark=mix(p.xyz,pattern.xyz,pattern.w);
    float w=data.z*wind;
    if(data.y==9.){
       p.y+=data.z*(.25+.12*wind)*sin(1.69*clock+modelMatrix[3].x*.23-position.z*1.83);
    }else if(w>.0001){
       float t=clock*1.43+p.x*.45+p.z*.37;
       p.x+=w*(.7*sin(t)+.24*sin(1.77*t+p.y)+.13);
       p.z+=w*.4*cos(t*.79);
    }
    vN=normalize(mat3(modelMatrix)*normal);
    vA=albedo;vB=shade;vTags=data;vP=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
 }
 `;
 const fragment=common+`
 uniform highp sampler2D shadowD;
 uniform mat4 sunVP;
 varying vec3 vN,vP,vA,vB,vMark;
 varying vec4 vTags;
 float shadow(vec3 p){
    vec3 q=(sunVP*vec4(p,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;
    float v=q.z-.00052;
    vec2 t=vec2(.00034,.00016);
    float a=step(v,texture2D(shadowD,q.xy+t).r)+step(v,texture2D(shadowD,q.xy-t).r)+step(v,texture2D(shadowD,q.xy+vec2(t.y,-t.x)).r)+step(v,texture2D(shadowD,q.xy+vec2(-t.y,t.x)).r);
    return mix(a*.25,1.,smoothstep(.31,.495,max(abs(q.x-.5),abs(q.y-.5))));
 }
 void main(){
   vec3 p=vP;
   if(mirrorPass>.5 && p.y<-.004)discard;
   vec3 n=normalize(vN);
   float kind=floor(vTags.y+.5);
   float l=dot(n,normalize(vec3(.49,.91,.32)));
   float facing=abs(dot(n,normalize(cameraPosition-p)));
   float smoothL=smoothstep(-.84,.9,l);
   float light=mix(smoothL,.14+.45*smoothstep(-.38,-.33,l)+.29*smoothstep(.36,.4,l)+.12*smoothstep(.83,.85,l),ink*.8);
   float occl=kind==4.?1.:shadow(p);
   vec2 uv=vec2(vMark.x+.39*vMark.z,vMark.y+.31*vMark.z);
   float lum=light*(.77+.23*occl);
   vec3 col=mix(vB,vA,lum);
   if(kind==1.){
     vec2 uv=p.xz;
     float d=length(uv),k=noise21(uv*.85)+.5*noise21(uv*2.9)+.15*noise21(uv*9.);
     float bands=step(.58,k)+step(.82,k)+step(1.09,k);
     col=mix(vB,vA,clamp(.2+.114*bands+.4*light+.165*k,0.,1.));
     col*=.67+.33*occl;
     col=mix(col,c_petal,biota.x*.7*step(.944,fract(p.y*2.1+.061*k)));
     col=mix(col,c_deep,(1.-biota.x-biota.z)*(1.-smoothstep(-.13,.15,p.y))*.48);
     vec2 speck=uv*vec2(4.,11.);
     col*=1.-.27*step(.89,noise21(speck));
   }else if(kind==3.){
     col=mix(vB,vA,.92+.08*sin(clock*1.6+p.x*1.93));
   }else if(kind==4.){
     col=mix(vB,vA,.26+light*.66);
     col*=.93+.07*smoothstep(.17,.3,noise21(vec2(uv.x*10.,uv.y*.65)));
   }else{
     float f=noise21(uv*vec2(4.7,3.1))+.26*noise21(uv*30.);
     if(kind==2.||kind==5.||kind==8.){
       vec2 a=vec2(vMark.x+vMark.z*.32,vMark.y+.54*vMark.z);
       float r=noise21(a*vec2(3.,1.67))+.18*noise21(a*8.);
       float h=abs(r-.54);
       float cuts=(1.-smoothstep(.002,.014+fwidth(r)*.43,h))*smoothstep(.69,.79,f);
       col=mix(col,c_ink,ink*(.67*cuts+.45*step(.88,noise21(a*vec2(24.,6.)))));
       float fleck=smoothstep(.89,.97,noise21(a*31.));
       col=mix(col,c_wood,.29*fleck);
       if(kind==5.)col*=.88+.16*smoothstep(.21,.265,l);
       if(kind==2.){
          float line=step(.72,noise21(a*vec2(8.,2.1)))*(1.-smoothstep(.17,.31,abs(n.x-.32)));
          col=mix(col,vA*1.07,.33+.23*occl);
          float vein=sin(a.x*27.+a.y*3.+r*4.);
          float face=dot(n,normalize(vec3(-.92,.04,-.47)));
          float streak=smoothstep(.976,.99,vein)*smoothstep(.31,.69,r);
          col=mix(col,vB,.72*smoothstep(.45,.54,face)+streak*.26);
          col=mix(col,vB*.76,.4*line+.63*(1.-smoothstep(-.55,-.47,l)));
       }
     }else if(kind==7.) {
       col=mix(col,vA,.26+.25*occl);
       col*=vec3(1.14,1.08,1.07);
       col=mix(col,c_petal+.06,.55*smoothstep(.81,.86,l));
       float warmth=smoothstep(.24,.87,n.y);
       col=mix(col,vB,.31*(1.-warmth)*smoothstep(.25,.61,f));
       col=mix(col,c_wood+.1,.91*step(.907,noise21(uv*vec2(25.,24.)))*smoothstep(-.1,.71,l));
       col=mix(col,c_wood,.42*smoothstep(.78,.84,f)*smoothstep(.3,.66,l));
     }else{
       float fleck=noise21(uv*33.);
       col=mix(col,c_ink,ink*.39*smoothstep(.822,.868,fleck));
       float g=noise21(uv*vec2(59.,14.));
       col=mix(col,c_ink,ink*.43*step(.873,g)*step(.09,.8-l));
       col=mix(col,c_mint,smoothstep(.86,.95,f)*.13);
     }
     if(kind!=2.&&kind!=7.)col*=.87+.13*occl;
     col*=.86+.14*smoothstep(0.,.52,p.y);
     if(kind!=7.&&kind!=4.)col=mix(col,c_ink,ink*.22*(1.-smoothstep(0.,.26,facing)));
   }
   col*=vTags.w;
   gl_FragColor=vec4(air(col,p),vTags.x);
 }
 `;
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 mat.defaultAttributeValues.pattern=[0,0,0,0];
 const shadowMat=new T.MeshDepthMaterial({side:T.DoubleSide});
 const skyMat=new T.ShaderMaterial({uniforms:U,depthWrite:false,side:T.BackSide,vertexShader:`
   varying vec3 ray;void main(){ray=position;vec4 q=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=q.xyww;}
 `,fragmentShader:common+`
   varying vec3 ray;void main(){
     vec3 d=normalize(ray);vec2 st=d.xz/max(d.y+.19,.02);
     vec3 sky=mix(c_haze,c_sky,smoothstep(-.064,.51,d.y));
     float n=noise21(st*vec2(1.8,6.6))+.41*noise21(st*vec2(12.,29.));
     sky=mix(sky,c_sun,.21*smoothstep(.73,.85,n)*smoothstep(.06,.35,d.y));
     float r=length(d-normalize(vec3(.122,.179,-1.)));
     vec3 other=sky;
     if(biota.x>.0001){
       vec3 e=normalize(vec3(-.22,.21,-1.)),right=normalize(cross(e,vec3(0,1,0))),u=normalize(cross(right,e));
       vec2 uv=vec2(dot(d,right),dot(d,u));uv=mat2(.95,-.31,.31,.95)*uv;
       float a=length(uv),ring=length(vec2(uv.x,uv.y*5.));
       if(dot(d,e)>0.){
        if(a<.162)sky=mix(c_sun,c_red,clamp(.45-uv.y*3.6+sin(uv.y*370.)*.055,0.,1.));
        if(ring<.32&&ring>.224&&(a>.162||uv.y<0.))sky=mix(sky,c_sun,.6+.32*sin(ring*813.));
       }
     }
     vec3 planet=sky;sky=other;
     {
       sky=mix(sky,c_sun,(.64-.39*biota.y)*exp(-r*7.));
       sky=mix(sky,c_sun+.028,1.-smoothstep(.098,.099,r));
     }
     sky=mix(sky,planet,biota.x);
     if(biota.z+biota.x+biota.y>.0001){
       vec2 a=st*110.;float f=hash(floor(a));sky+=.85*(biota.x+biota.y+biota.z)*c_sun*step(.994,f)*(1.-smoothstep(.08,.22,length(fract(a)-.5)));
       sky=mix(sky,c_mint,.44*biota.z*smoothstep(.21,.52,d.y)*smoothstep(.42,.85,noise21(vec2(d.x*5.+clock*.07,d.y*1.5+d.z*4.))));
     }
     gl_FragColor=vec4(sky*(1.-room),0.);
   }
 `});
 const sky=new T.Mesh(new T.SphereGeometry(1,24,16),skyMat);sky.frustumCulled=false;sky.renderOrder=-50;
 const waterU={...U,reflection:uni(lake.texture),reflectVP:uni(new T.Matrix4())};
 const waterMat=new T.ShaderMaterial({uniforms:waterU,side:T.DoubleSide,vertexShader:`
   attribute vec3 tint; varying vec3 vWater;varying vec3 vP;void main(){vWater=tint;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
 `,fragmentShader:common+`
   varying vec3 vWater;uniform highp sampler2D reflection;uniform mat4 reflectVP;varying vec3 vP;
   void main(){
      vec4 q=reflectVP*vec4(vP,1.);vec2 uv=q.xy/q.w*.5+.5;
      vec2 w=vP.xz;
      float t=clock*(.28+wind*.33);
      float a=noise21(vec2(w.x*1.42,w.y*12.+t)),b=noise21(w*vec2(5.,31.)-vec2(t*.55,t));
      vec2 d=vec2(a+.32*b-.66,b-.5);
      vec3 refl=texture2D(reflection,clamp(uv+d*vec2(.034,.009),.001,.999)).rgb;
      float k=abs(normalize(cameraPosition-vP).y);
      vec3 col=mix(vWater,refl,.53-.26*k);
      col=mix(col,c_foam,.074+.123*a+.072*step(.83,a)); col*=.88;
      float r=length(w),l=mix(r-.22*sin(4.*atan(w.y,w.x)),w.y+.42*sin(w.x*.81+sin(w.y*.45)),smoothstep(9.,22.,r))-.09*sin(w.x*2.61+w.y*3.);
      float foam=(1.-smoothstep(.027,.068,abs(fract(l*1.98-.26*t)-.5)))*smoothstep(.39,.74,a);
      col=mix(col,c_sun,.28*step(.875,b)+foam*.27+.24*step(.77,a*b));
      gl_FragColor=vec4(air(col,vP),.0196);
   }
 `});
 const world=new T.Scene(),post=new T.Scene(),flatCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const postU={...U,colors:uni(main.texture),depths:uni(main.depthTexture),nib:uni(1)};
 // A line falls where a neighbour lies well behind, or belongs to something else.
 const inkLines=`
   uniform highp sampler2D colors,depths;uniform vec2 nearFar;
   float linearD(vec2 uv){
     float d=texture2D(depths,uv).r;
     return nearFar.x*nearFar.y/(nearFar.y-d*(nearFar.y-nearFar.x));
   }
   float edge(vec2 u,float z,float id){
     float d=linearD(u);
     float jump=(d-z)/max(z,.45);
     float band=abs(texture2D(colors,u).a-id);
     return max(smoothstep(.013,.03,jump),.78*smoothstep(.08,.24,band)*smoothstep(-.012,.013,jump));
   }
   vec3 inked(vec3 rgb,vec2 uv,vec2 s,float z,float id){
     float a=edge(uv+vec2(s.x,0.),z,id),b=edge(uv-vec2(s.x,0.),z,id);
     float d=edge(uv+vec2(0.,s.y),z,id),e=edge(uv-vec2(0.,s.y),z,id);
     float f=clamp(max(max(a,b),max(d,e))*.90+(a+b+d+e)*.14,0.,1.);
     return mix(rgb,mix(c_ink,c_range,haze(z)*.73),ink*f*(.94-.53*haze(z))*(1.-smoothstep(53.,78.,z))*(1.-room*smoothstep(7.,18.,z)));
   }
   vec3 graded(vec3 rgb){
     vec3 u=vec3(.57735);float angle=drift*(sin(clock*.27)*.14+sin(clock*.83)*.063);
     rgb=rgb*cos(angle)+cross(u,rgb)*sin(angle)+u*dot(u,rgb)*(1.-cos(angle));
     return mix(vec3(dot(rgb,vec3(.26,.6,.14))),rgb,1.+.072*ink);
   }
 `;
 const printMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:postU,
   vertexShader:`varying vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:common+inkLines+`
   varying vec2 xy;
   uniform float nib;
   void main(){
     vec4 base=texture2D(colors,xy);
     vec3 rgb=base.rgb;vec2 px=gl_FragCoord.xy;
     float z=linearD(xy);
     float salt=hash(px)-hash(px+113.);
     if(ink>.05){
       vec2 s=(nib+salt*.12)/screenRes;
       rgb=inked(rgb,xy,s,z,base.a);
       float tone=sin((px.x+px.y)*1.63)*cos((px.x-px.y)*1.63);
       rgb*=1.-(.066+.124*biota.x)*smoothstep(.54,.91,tone);
     }
     rgb=graded(rgb);
     rgb+=salt*(.012+ink*.033);
     rgb*=1.-.32*smoothstep(.32,.82,length(xy-vec2(.5,.54)));
     gl_FragColor=vec4(rgb,1.);
   }`
 });
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),printMat));

 // The renderer owns one scene per seed. A tile owns its meshes, colliders,
 // living populations and animations. No region boundary triggers a rebuild.
 const terrain=new T.Group(),waters=new T.Group(),pollen=new T.Group();
 terrain.name='The living continent';waters.name='Watershed';pollen.name='Airborne seeds';
 world.add(sky,terrain,waters,pollen);
 const cells=new Map(),tileSize=16;
 // Reflection coordinates are projected with the camera that actually
 // captured the water texture. The ink pass and ripples still run each
 // frame. Refresh as soon as the camera has moved appreciably, or the
 // detail preset, scene or render target has changed.
 const reflected={at:-Infinity,x:0,y:0,z:0,yaw:0,tilt:0,zoom:0,fov:0,w:0,h:0};
 const realtime=typeof window!=='undefined'&&window.document;
 function needsReflection(pose,zoom,t,w,h){
    if(!realtime&&!handheld)return true; // Full rate for film export
    const a=reflected,age=abs(a.at-t);
    if(age<(handheld?.235:.136)&&a.w===w&&a.h===h&&a.zoom===zoom&&
       abs(pose.fov-a.fov)<2.4&&abs(pose.tilt-a.tilt)+abs(pose.yaw-a.yaw)<.105&&
       hypot(pose.x-a.x,pose.y-a.y,pose.z-a.z)<(handheld?.49:.26))return false;
    Object.assign(a,{x:pose.x,y:pose.y,z:pose.z,yaw:pose.yaw,tilt:pose.tilt,fov:pose.fov,zoom,w,h,at:t});return true
 }
 const theme={seed:-1,growth:-1};
 let geo,airMat,focusX=Infinity,focusZ=Infinity,shadowX=Infinity,shadowZ=Infinity;
 let travel=1,tempo=.31,gentle=false; // gentle: never build more than one tile at a time
 let resources=[],solid=[],steps=[],animals=[],motion=[],pending=[],viewers=[];
 const pigments=palettes.map(p=>Object.fromEntries(Object.keys(p).filter(k=>k!=='name').map(k=>[k,tint(p[k])])));
 function climate(c){
   U.mood.value=c.kind;U.dew.value=(geo.law.realm===0?.79:geo.law.realm===1?.36:.0)*c.w[0];
   U.biota.value.set(c.w[1],c.w[4],c.w[5],c.w[6]);
   for(const k in pigments[0]){
     let out=U['c_'+k].value;out.set(0,0,0);
     for(let i=0;i<8;i++)if(c.w[i])out.addScaledVector(pigments[i][k],c.w[i])
   }
 }
 function region(x,z){return geo.at(x,z)}
 function floorAt(x,z){
   if(geo.law.realm===2&&x*x+z*z<16 && hypot(x,z)+.108*sin(x*2+z*.33)+.051*cos(z*3)<3.68)return .277+.022*sin(x*2.3)*cos(z*2);
   return geo.at(x,z).y
 }
 function discard(rec){
    for(let obj of [rec.group,rec.water,rec.air])if(obj){
       obj.removeFromParent();obj.traverse(m=>{if(m.geometry)m.geometry.dispose()})
    }
 }
 function resetLand(s){
   for(const cell of cells.values())discard(cell);
   cells.clear();motion=[];animals=[];solid=[];steps=[];pending=[];viewers=[];
   geo=geography(s.seed,s);theme.seed=s.seed;theme.growth=s.growth;
       reflected.at=-Infinity;focusX=shadowX=Infinity
 }
 function addCell(spec,s){
    const {key,type,x,z}=spec;
    const cell={...spec,group:new T.Group(),colliders:[],resources:[],ledges:[],movers:[],fauna:[]};
    cell.group.name=key;cell.group.position.set(x,spec.y||0,z);terrain.add(cell.group);
    cells.set(key,cell);
    populate(cell,s);
    cell.group.updateMatrixWorld(true);
    if(cell.water)waters.add(cell.water);
    if(cell.air)pollen.add(cell.air);
    return cell
 }
 function refresh(x,z){
    motion=[];resources=[];solid=[];steps=[];animals=[];viewers=[];
    for(let cell of cells.values()){
       const d=hypot(cell.x-x,cell.z-z);
       const active=d<cell.radius+2;
       cell.group.visible=active;
       if(cell.water)cell.water.visible=active;
       if(cell.air)cell.air.visible=active;
       if(!active)continue;
       resources.push(...cell.resources);
       if(d<cell.reach||cell.type==='life'&&d<47){
          solid.push(...cell.colliders);steps.push(...cell.ledges);
          animals.push(...cell.fauna)
       }
       if(cell.water)viewers.push(cell.water);
       motion.push(...cell.movers)
    }
 }
 function schedule(s,x,z){
    const tele=hypot(focusX-x,focusZ-z)>24;
    focusX=x;focusZ=z;
    for(let [key,rec] of cells){
       if(key!=='grove'&&hypot(x-rec.x,z-rec.z)>rec.radius+14){
         discard(rec);cells.delete(key)
       }
    }
    const queue=[];
    for(let i=floor(x/16)-7;i<=floor(x/16)+7;i++)for(let j=floor(z/16)-7;j<=floor(z/16)+7;j++){
       const X=i*16+8,Z=j*16+8,d=hypot(X-x,Z-z);
       if(d>108)continue;
       const base={i,j,x:X,z:Z,seed:geo.hash(i,j,187),reach:29,id:geo.at(X,Z).kind,d};
       for(let [type,radius] of [['ground',handheld?86:108],['groves',handheld?63:75],['life',handheld?35:48]]){
         if(d>radius)continue;
         let key=type+'/'+i+'/'+j;
         if(!cells.has(key))queue.push({...base,key,type,radius,priority:d/radius})
       }
    }
    for(let o of geo.near(x,z,2)){
       const d=hypot(x-o.x,z-o.z),radius=o.key===0?100:87,key=o.key===0?'grove':'site/'+o.i+'/'+o.j;
       if(d>radius||cells.has(key))continue;
       queue.push({key,type:o.key===0?'home':'sanctum',seed:o.seed,id:o.kind,x:o.x,z:o.z,y:o.key?o.base-.27:0,radius,d,reach:48,priority:d/radius})
    }
    pending=queue.sort((a,b)=>a.priority-b.priority);
    if(tele&&!gentle){
       if(handheld||realtime){
          while(pending.length&&pending[0].priority<(handheld?.66:.75))addCell(pending.shift(),s)
       }else{
          for(const spec of pending)addCell(spec,s);
          pending=[]
       }
       shadowX=Infinity
    }
    refresh(x,z)
 }
 function ensure(s,pose=s){
    travel=s.travel??1;tempo=s.tempo??.31;
    const x=pose.x??0,z=pose.z??17.5;
    if(theme.seed!==s.seed||theme.growth!==s.growth||geo?.stamp!==landKey(s))resetLand(s);
    if(hypot(focusX-x,focusZ-z)>2.25)schedule(s,x,z);
    if(pending.length){
       const t=performance.now();
       do{addCell(pending.shift(),s)}while(pending.length&&(pending[0].priority<(handheld?.66:.78)||performance.now()-t<5));
       refresh(x,z)
    }
    climate(geo.at(x,z))
 }
 function castSun(x,z){
    if(hypot(x-shadowX,z-shadowZ)<11)return;
    shadowX=x;shadowZ=z;
    const step=66/shadowSize,ox=round(x/step)*step,oz=round(z/step)*step;
    lightCam.position.set(ox+22,63,oz-21);lightCam.lookAt(ox,0,oz);lightCam.updateMatrixWorld();
    U.sunVP.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse);
    R.setRenderTarget(lightMap);
    sky.visible=waters.visible=pollen.visible=false;world.overrideMaterial=shadowMat;
    for(let c of cells.values())if(c.living)c.living.visible=false;
    R.render(world,lightCam);
    for(let c of cells.values())if(c.living)c.living.visible=true;
    world.overrideMaterial=null;sky.visible=waters.visible=pollen.visible=true;
    R.setRenderTarget(null)
 }
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 function draw(s,t,pose,w,h){
   ensure(s,pose);
   if(canvas.width!==w||canvas.height!==h)R.setSize(w,h,false);
   main.setSize(w,h);
   const k=handheld?min(.37,432/w):min(.51,812/w);lake.setSize(max(48,round(w*k)),max(48,round(h*k)));
   U.clock.value=t;U.wind.value=s.wind;U.drift.value=s.trip;U.ink.value=s.style==='soft'?0:1;
   U.count.value=s.fireflies;U.screenRes.value.set(w,h);postU.nib.value=sat(h/890,.83,1.9);
   camera.position.set(pose.x,pose.y,pose.z);camera.rotation.set(pose.tilt,pose.yaw,0,'YXZ');
   camera.fov=pose.fov;camera.aspect=w/h;camera.zoom=s.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   // Set up the static shadow map before culling the animated inhabitants.
   castSun(pose.x,pose.z);
   for(let move of motion)move(t,pose);
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   if(pose.y>0&&viewers.some(m=>frustum.intersectsObject(m))&&needsReflection(pose,s.zoom,t,w,h)){
     mirrored.copy(camera);mirrored.position.y=-pose.y;mirrored.rotation.set(-pose.tilt,pose.yaw,0,'YXZ');mirrored.updateMatrixWorld(true);
     waterU.reflectVP.value.multiplyMatrices(mirrored.projectionMatrix,mirrored.matrixWorldInverse);
     U.mirrorPass.value=1;waters.visible=pollen.visible=false;R.setRenderTarget(lake);R.render(world,mirrored);
     U.mirrorPass.value=0;waters.visible=pollen.visible=true
   }
   R.setRenderTarget(main);R.render(world,camera);
   R.setRenderTarget(null);R.render(post,flatCamera)
 }
 function populate(rec,s){
   let group=rec.group;const {movers,colliders,ledges,seed,id,x:ox,z:oz}=rec,oy=rec.y||0;
   let p=palettes[id];
   const g=s.growth,ice=id===5,dune=id===1,night=id===4,ash=id===2;

   let r=random(seed),serial=0;
   const reset=k=>{r=random(seed+Math.imul(k|0,1580030173))},rnd=(lo=0,hi=1)=>lo+(hi-lo)*r(),pick=a=>a[floor(r()*a.length)],chance=f=>r()<f;
   const cols=new Map(),C=h=>{if(!cols.has(h))cols.set(h,rgb(h));return cols.get(h)};
   const instance=()=>.062+((++serial*107)%227)/256;
   let positions=[],lights=[],darks=[],tags=[],index=[];
   const vert=(x,y,z,a,b,k,n,breeze=0,amp=1)=>{
     positions.push(x,y,z);lights.push(a[0],a[1],a[2]);darks.push(b[0],b[1],b[2]);tags.push(n,k,breeze,amp)
   };
   function flush(parent=group,name='Garden'){
     if(!positions.length)return;
     const geo=new T.BufferGeometry();
     for(const [attr,arr,size] of [['position',positions,3],['albedo',lights,3],['shade',darks,3],['data',tags,4]]){
       if(attr==='albedo'||attr==='shade'){
         const bytes=new Uint8Array(arr.length);
         for(let i=0;i<arr.length;i++)bytes[i]=round(arr[i]*255);
         geo.setAttribute(attr,new T.Uint8BufferAttribute(bytes,size,true))
       }else geo.setAttribute(attr,new T.Float32BufferAttribute(arr,size))
     }
     geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,mat);mesh.name=name;parent.add(mesh);
     positions=[];lights=[];darks=[];tags=[];index=[];return mesh
   }
   // Scenery is marked by where it stands in the world. Anything that moves
   // carries its own coordinates instead, or it would slide through its markings.
   function pinPattern(mesh,scale=1,shift=()=>0){
     const p=mesh.geometry.attributes.position,own=new Float32Array(p.count*4);
     for(let i=0;i<p.count;i++){
       const s=shift(i);
       own.set([p.getX(i)*scale+s,p.getY(i)*scale+s*1.7,p.getZ(i)*scale,1],i*4)
     }
     mesh.geometry.setAttribute('pattern',new T.BufferAttribute(own,4));return mesh
   }
   function strip(start,n,m,reverse=false,wrap=true){
     for(let h=0;h<m;h++)for(let i=0;i<(wrap?n:n-1);i++){
       const a=start+h*n+i,b=a+n,c=i===n-1?a-n+1:a+1,d=c+n;
       if(reverse)index.push(a,c,b,b,c,d);else index.push(a,b,c,b,d,c)
     }
   }
   function orb(x,y,z,w,h,d,lit,dark,k=0,n=8,m=5,crinkle=.08,breeze=0,turn=0,tilt=0,tag=0){
     if(w<.001||h<.001||d<.001)return;
     const a=C(lit),b=C(dark),start=positions.length/3,key=tag||instance(),cp=cos(turn),sp=sin(turn),ct=cos(tilt),st=sin(tilt),phase=r()*TAU;
     for(let j=0;j<=m;j++){
        let t=j/m,ph=(t-.5)*pi,rad=j===0||j===m?0:cos(ph);
        for(let i=0;i<n;i++){
          const th=i*TAU/n,f=rad*(1+crinkle*(.44*sin(th*3.0+phase+ph)+rnd(-.56,.56)));
          const u=w*f*cos(th),v=d*f*sin(th),Y=h*sin(ph),X=ct*u+st*Y;
          vert(x+X*cp-v*sp,y+ct*Y-st*u,z+v*cp+X*sp,a,b,k,key,breeze,.8+t*.24)
        }
     }
     // Fan triangles at the poles avoid a ring of near-zero-area faces.
     for(let j=0;j<m;j++)for(let i=0;i<n;i++){
       const a=start+j*n+i,c=i===n-1?a-n+1:a+1;
       if(j>0)index.push(a,a+n,c);
       if(j<m-1)index.push(a+n,c+n,c)
     }
     return key
   }
   function profile(x,y,z,layers,a0,b0,k=0,n=11,rough=.11,yaw=0,wind=0,tag=0){
     let key=tag||instance(),a=C(a0),b=C(b0),start=positions.length/3,rad=[];
     for(let i=0;i<n;i++)rad.push(rnd(1-rough,1+rough));
     let c=cos(yaw),u=sin(yaw);
     for(let j=0;j<layers.length;j++){
       let [h,xr,zr=xr,lx=0,lz=0,l=1]=layers[j];
       for(let i=0;i<n;i++){
         let ang=TAU*i/n,w=rad[i]*(1+rnd(-.22,.22)*rough);
         let X=lx+w*xr*cos(ang),Z=lz+w*zr*sin(ang);
         vert(x+c*X-u*Z,y+h,z+c*Z+u*X,a,b,k,key,wind,l)
       }
     }
     strip(start,n,layers.length-1);return key
   }
   const crossV=vec(),tangent=vec(),aux=vec();
   function tube(pts,light,dark,k=0,n=8,steps=4,rough=.05,wind=0,tag=0){
     const coords=pts.map(v),len=coords.length-1,m=steps*len,start=positions.length/3,key=tag||instance(),a=C(light),b=C(dark);
     const path=len<2?null:new T.CatmullRomCurve3(coords,false,'catmullrom',.5),centers=[];
     for(let j=0;j<=m;j++)centers.push(path?path.getPoint(j/m):coords[0].clone().lerp(coords[1],j/m));
     const axis=vec(),phase=r()*TAU;
     for(let j=0;j<=m;j++){
       let q=centers[j],f=j/steps,i=min(len-1,floor(f)),rad=pts[i][3]+(pts[i+1][3]-pts[i][3])*(f-i);
       tangent.subVectors(centers[min(j+1,m)],centers[max(0,j-1)]).normalize();
       if(!j){axis.set(1,0,0);if(abs(tangent.x)>.9)axis.set(0,1,0)}
       axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
       crossV.crossVectors(axis,tangent);
       for(let i=0;i<n;i++){
         let th=i*TAU/n,u=cos(th),v=sin(th),w=rad*(1+rough*(.46*sin(th*4+phase+j*.311)+rnd(-.62,.62)));
         aux.copy(q).addScaledVector(axis,u*w).addScaledVector(crossV,v*w);
         vert(aux.x,aux.y,aux.z,a,b,k,key,wind*j/m,1+.046*sin(th*4+phase))
       }
     }strip(start,n,m);return key
   }
   const cane=(x,y,z,X,Y,Z,w,W,col,shade,k=0,n=5,wind=0)=>tube([[x,y,z,w],[X,Y,Z,W]],col,shade,k,n,1,0,wind);
   function blade(x,y,z,angle,len,out,w,a0,b0,k=0,wind=.086,m=5,curl=.28){
     const start=positions.length/3,n=instance(),a=C(a0),b=C(b0),c=cos(angle),sn=sin(angle),tw=rnd(-.41,.41);
     for(let j=0;j<=m;j++){
       let f=j/m,sh=sin(f*pi),wide=w*(.04+pow(abs(sh),.81)*(1.15-.26*f)),along=out*(.33*f+.67*f*f),
           X=x+c*along,Z=z+sn*along,Y=y+f*len+sh*abs(len)*curl;
       for(let i=-1;i<=1;i++){
          const q=-i*wide,h=abs(i)*wide*.34+tw*q;
          vert(X-sn*q+h*c,Y-h*.44,Z+c*q+h*sn,a,b,k,n,wind*f*f,(.63+f*.45)*(i===-1?.91:1))
       }
     }
     strip(start,3,m,false,false)
   }
   function shadowPatch(x,y,z,w,d,lit=p.deep,fall=.6){
     const n=13,mark=0.09375,start=positions.length/3,c=C(lit);
     for(let i=0;i<n;i++){
       let q=i*TAU/n,k=rnd(.85,1.15);vert(x+cos(q)*k*w,y,z+sin(q)*k*d,c,c,0,mark,0,fall)
     }
     for(let i=1;i<n-1;i++)index.push(start,start+i+1,start+i)
   }
   function collider(x,z,r,base=-2,top=9){colliders.push({x:x+ox,z:z+oz,r,base:base+oy,top:top+oy})}
   function stepOn(x,z,w,d,y){ledges.push({x:x+ox,z:z+oz,w,d,y:y+oy})}
   function at(x,z){return floorAt(x+ox,z+oz)-oy}
   function ground(){
      const a=C(ice?p.stone:p.lawn),b=C(p.under),off=positions.length/3;
      for(let j=0;j<=20;j++)for(let i=0;i<132;i++){
         let t=i*TAU/132,d=.001+j*.1815,x=d*cos(t),z=d*sin(t);
         d-=.9*(d/3.6)**2*(.108*sin(x*2+z*.33)+.051*cos(z*3));
         x=d*cos(t);z=d*sin(t);
         vert(x,.277+.022*sin(x*2.3)*cos(z*2),z,a,b,1,.09375,0,rnd(.92,1.02))
      }
      strip(off,132,20,true);
      profile(0,0,0,[[-.45,3.92],[.04,3.87],[.19,3.75],[.265,3.59],[.255,2.9]],p.stone,p.slate,8,76,.033);
      for(let j=0;j<88;j++){
        const t=TAU*j/88,l=rnd(3.48,3.68),x=l*sin(t),z=l*cos(t),w=rnd(.17,.38);
        profile(x,0,z,[[-.12,w,w*.73],[.054,w,w*.65],[.236,w*.83,w*.58],[.27,w*.65,w*.5],[.27,.003]],pick([p.slate,p.stone,p.stone]),p.range,8,7,.1,-t)
      }
      for(let j=0;j<7;j++){
        const a=.177+j*.068+.127*sin(j*1.23),d=3.42+j*.765,x=d*sin(a),z=d*cos(a),w=rnd(.71,.923),y=.145+.042*cos(j*3.3);
        profile(x,-.22,z,[[0,w,.55],[.218,w,.515],[.215+y,w*.842,.42],[.219+y,w*.44,.17],[.221+y,.002]],p.stone,p.slate,8,15,.088,-a);
        stepOn(x,z,w*.93,.52,y)
      }
      for(let j=0;j<29;j++){
         let t=rnd(.81,TAU),d=rnd(5,7.3);
         for(let i=0;i<9;i++){
           let a=t+rnd(-.12,.12),f=d+rnd(-.45,.45),x=sin(a)*f,z=cos(a)*f,w=rnd(.057,.254);
           orb(x,.014+i*.0009,z,w,.017,w*.87,pick([p.turf,p.moss,p.mint]),p.deep,0,9,3,.11);
           if(i===0&&r()>.21)lotus(x,.031,z,rnd(.11,.183))
         }
      }
      flush(group,'Pond · travertine terraces and water lilies')
   }
   function feedingSite(kind,x,y,z,r){
      rec.resources.push({kind,x:x+ox,y:y+oy,z:z+oz,r,stock:1,last:-100})
   }
   function rock(x,y,z,w,h,d,col,shade,solid=true){
      if(solid&&w>.54&&d>.46&&h<.61&&y+h+oy>.05)feedingSite('stone',x,y+h,z,min(w,d)*.62);
      let k=profile(x,y,z,[[-.25*h,w*.96,d*.91],[.094*h,w,d],[h*.68,w*.86,d*.79],[h*.94,w*.72,d*.72],[h,w*.52,d*.53],[h,.001]],col,shade,8,12,.136);
      if(solid){if(h>.61)collider(x,z,min(w,d)*.89,y-.5,y+h);else stepOn(x,z,w*.85,d*.85,y+h)}
      return k
   }
   function lotus(x,y,z,h){
      feedingSite('lotus',x,y+.62*h,z,h);
      for(let i=0;i<11;i++)blade(x,y,z,TAU*i/11,h*rnd(.4,.94),h*(.38+i*.041),h*.21,i%2?p.wood:p.petal,p.red,7,.01,4,.04);
      orb(x,y+h*.62,z,h*.19,h*.23,h*.18,p.light,p.straw,3,6,4)
   }
   function arch(anchors,k){
     reset(k*333+527);const close=k<10;
     let s=anchors.map(([x,y,z,w])=>[x,y,z,w*.98]);
     tube(s,close?p.barkHi:p.ridge,close?p.bark:p.dark,5,close?17:11,8,.115);
     const curve=new T.CatmullRomCurve3(s.map(v),false,'catmullrom',.5);
     function point(t){let q=curve.getPoint(t),u=t*(s.length-1),i=min(floor(u),s.length-2);
       return [q.x,q.y,q.z,mix(s[i][3],s[i+1][3],u-i)]}
     for(let i=0;i<=70;i++){const [x,y,z,w]=point(i/70);if(y-w<at(x,z)+3.67)collider(x,z,w*.996,y-w,y+w)}
     for(let i=0;i<(close?17:7);i++){
       const t=rnd(.08,.92),[x,y,z,w]=point(t),a=r()*TAU,c=cos(a),u=sin(a),l=(i%4===0?.94:.69);
       for(let j=0;j<(close?10:5);j++){
         const dx=x+w*c*l+rnd(-.26,.26)*w,dy=y+rnd(-.38,.42)*w,dz=z+w*u*l+rnd(-.28,.28)*w,f=rnd(.05,.22)*w;
         orb(dx,dy,dz,f,f*rnd(.58,1.36),f,pick([p.stain,p.stain,p.red]),p.bark,5,7,4,.19)
       }
     }
     for(let i=0;i<(close?25:9);i++){
       const t=rnd(.18,.81),[x,y,z,w]=point(t),[X,Y,Z]=point(t+rnd(.018,.13)),d=min(y-1.08,rnd(.62,4.96)),l=rnd(.015,.052);
       const below=y-w-d;
       if(chance(.63)){
         tube([[x,y,z,l],[x-.19,below+.65,z+.23,l],[.62*x+.38*X,below,z+.17,l],[X,Y,Z,l*.63]],p.dark,p.ink,5,4,4,.06,.08)
       }else{
         tube([[x,y,z,l],[x-.19,below+.63,z,l*.8],[x-.21,below,z+.1,.006]],p.deep,p.ink,5,4,3,.1,.17);
         if(i%3===1)orb(x-.21,below,z+.1,.079,.18,.076,p.straw,p.red,7)
       }
     }
   }
   function bridges(){
      if(dune)return;
      if(!ice&&id!==7&&id!==6)arch([[-10.9,-1,-2.2,2.48],[-10.6,3,-2,1.96],[-9.2,6.5,-2.4,1.69],[-6.2,8.65,-4.6,1.46],[-2.22,10.7,-5.9,1.3],[1.56,11.24,-6,1.14],[5.7,9.33,-4.4,1.29],[8.17,6.7,-3.1,1.31],[10.36,3.37,-2.3,1.69],[11.4,-1,-1.9,2.26]],1);
      arch([[-26,-1,-9,1.99],[-16,4.4,-13,1.44],[-7,4.94,-17,1.06],[.3,3.41,-21,1.18],[11,7.8,-20,1.54],[22,3.3,-18,1.2],[26,-1,-16,1.38]],17);
      flush(group,'The sleeping arches · root, crust and hanging vines');
   }

 function tree(ox,oz,height=1,age=1,rotate=0){
   if(age<.012)return;
   reset(943);
   const ax=cos(rotate),az=sin(rotate);
   function grow(x,y,z,w=0){
     const h=height*age;
     return [ox+(ax*x-az*z)*h,.29+y*h,oz+(az*x+ax*z)*h,w*height*sqrt(age)]
   }
   const bark=(arr,n=10,lw=1.25,c=p.stain,hi=p.wood)=>tube(arr.map(a=>grow(...a)),hi,c,2,n>14?16:7,n>14?7:3,.087);
   let heads=[],branches=[];
   // Primary branches are distributed in three dimensions, at several heights.
   for(let i=0;i<12;i++){
     const t=TAU*i/12+rnd(-.15,.15),d=rnd(3.2,4.5),x=cos(t)*d,z=sin(t)*d*.79,
       X=x+1.04,y=rnd(3.69,4.96),bend=rnd(-.67,.42),Y=y-3.29;
     const branch=[[.12,2.99,0,.235],[.74,3.39,.07,.205],[1.01+x*.37,3.58+Y*.21,z*.4,.149],[1.02+x*.67,3.58+Y*.54,z*.71,.125],[1+x*.82,y-.04,z*.92,.077],[X,y+.17,z,.023]];
     if(x<-.62){branch[0]=[.13,2.83,.03,.19];branch[1]=[.02,3.39,.03,.17];branch[2]=[.44+x*.33,3.57+Y*.24,z*.44,.137]}
     for(let j=0;j<3;j++){
       let off=rnd(-.74,.85),xx=X+rnd(-.79,.8),zz=z+off,yy=y+rnd(.02,.59);
       let a=branch.slice(3,5).map(a=>[...a.slice(0,3),.067]);
       a.push([xx*.93,yy-.13,zz*.94,.044],[xx,yy,zz,.012]);branches.push(a);
       heads.push(grow(xx,yy,zz,rnd(.56,1.05)))
     }
     branches.push(branch)
   }
   // A second, uplifted spray leaves an asymmetric opening above the trunk.
   const B=[[.28,2.91,.18,.24],[.93,3.8,-.04,.22],[.58,4.24,-.27,.161],[.11,4.75,-.14,.135],[.39,5.38,.04,.078],[1.23,5.92,.16,.035]];
   for(let i=0;i<9;i++){
     let t=TAU*i/9,x=rnd(1.45,2.84)*cos(t)-.04,y=5.66+rnd(-.11,.72),z=1.46*sin(t);
     branches.push([[.18,4.75,-.14,.119],[x*.32,5.22,z*.36,.09],[x*.82,y-.25,z,.058],[x,y,z,.019]]);
     heads.push(grow(x,y,z,rnd(.62,1.08)))
   }
   branches.forEach(a=>bark(a));reset(7145);
   for(let j=0;j<13;j++){
     const t=j*TAU/13,dx=cos(t),dz=sin(t),l=rnd(.87,2.71);
     bark([[0,.66,0,.26],[dx*.46,.24,dz*.36,.205],[dx*l*.66,.11,dz*l*.48,.108],[dx*l,.021,dz*l*.7,.013]],9)
   }
   bark(B,29,1.38);
   const trunk=[[0,.06,0,.66],[.13,.52,-.14,.48],[.74,1.24,-.08,.41],[.8,1.73,.08,.33],[.23,2.56,0,.31],[.05,3.11,0,.245],[-.7,3.71,-.31,.12],[-1.33,4.11,-.68,.012]];
   bark(trunk,70,1.74);
   bark([[-.51,.04,.34,.25],[.08,.32,.38,.186],[.59,.98,.32,.17],[.99,1.56,.1,.13],[.84,2.14,.04,.039]],21,1.12);
   bark([[.21,1.02,.1,.082],[.57,1.65,.41,.145],[.34,2.26,.32,.14],[-.19,2.82,.02,.12],[-.24,3.25,-.11,.065]],35,1.12);

   for(let a of trunk.slice(0,5)){let [x,y,z,w]=grow(...a);collider(x,z,w+.02,y-.52,y+.63)}
   for(let j=0;j<18;j++){
     const f=j/18,t=j*2.402,d=.39-.16*f;
     let [x,y,z,w]=grow(.11+sin(f*3.42)*.66+d*sin(t),.36+f*2.35,d*cos(t),rnd(.027,.084));
     orb(x,y,z,w,w*.68,w,p.wood,p.stain,2,6,4)
   }
   flush(group,'Heartwood · spiral buttresses');
   for(let j=0;j<heads.length;j++){
     reset(5698+j);const [x,y,z,w]=heads[j];
     let a=night?p.light:p.petal,c=night?p.straw:p.flower,b=p.red;
     if(!night&&j%3===0)a=paint(a,c,.49);
     orb(x,y,z,w*.79,w*.27,w*.61,c,p.wine,7,11,6,.29,.047);
     for(let n=0;n<18;n++){
       const t=n*2.4,d=w*sqrt(n/17)*.83,X=x+d*cos(t),Z=z+d*sin(t)*.87,Y=y+w*(rnd(.03,.32)-.12*n/18);
       let h=rnd(.135,.36)*w;
       const shade=pick([b,b,c,p.wine]);
       orb(X,Y,Z,h*1.03,h*.8,h,n%3?a:c,shade,7,7,4,.24,.061);
       if(n%2===0){
          orb(X+h*.3,Y+h*.61,Z+h*.25,h*.236,h*.28,h*.232,p.wood,c,7,5,3,.24,.063);
       }
     }
     for(let n=0;n<7;n++){
       let ang=n*2.399,d=rnd(.21,.81)*w,X=x+cos(ang)*d,Y=y+w*.08,Z=z+sin(ang)*d,h=w*rnd(.57,1.39),bias=rnd(-.12,.12);
       cane(X,Y,Z,X+bias,Y-h,Z+.07,.013,.004,p.wine,p.dark,5,4,.13);
       for(let m=0;m<7;m++){
          const f=m/7,size=w*rnd(.051,.123)*(1.41-f);
          orb(X+bias*f+sin(m*5)*size*.49,Y-f*h,Z+.07*f+cos(5*m)*size*.48,size*.79,size*1.49,size*.78,m%3?c:a,m%2?b:p.wine,7,4,3,.185,.13*f,ang,.19*sin(m));
       }
       if(chance(.42))orb(X+bias,Y-h,Z+.07,.023,.043,.023,p.light,p.flower,3,6,4,.05,.13);
     }
     if(j%15===14)flush(group,'Pendulous spore sprays')
   }
   flush(group,'Spore blossoms')
 }
 function agave(x,y,z,h,k=1,n=13){
    if(h>.23&&h<1.15)feedingSite('rosette',x,y+h*.61,z,.33*h);
    if(h>1.46)collider(x,z,h*.32,y-.21,y+h*1.09);
    const [a,b,c]=[[p.mint,p.turf,p.under],[p.moss,p.under,p.deep],[p.turf,p.deep,p.dark],[p.under,p.dark,p.ink],[p.straw,p.stain,p.wine]][k];
    for(let j=0;j<n;j++){
      let t=j*2.39996+x,rad=.59*h*j/n,L=h*(1-j/n*.71)*rnd(.78,1.33);
      blade(x+.22*rad*cos(t),y-.047,z+.22*rad*sin(t),t,L,h*(j/n*.82+.16),h*rnd(.083,.235),j%3?a:b,j%3?b:c,0,L*.046,5,.076)
    }
 }
 function mound(x,y,z,w,k=0,n=10){
   if(w>1.22)collider(x,z,w*.64,y-.31,y+w*1.15);
   const [a,b]=[[p.moss,p.turf],[p.turf,p.deep],[p.lawn,p.under],[p.under,p.dark],[p.mint,p.turf]][k];
   orb(x,y+w*.266,z,w*.83,w*.77,w*.8,a,b,0,10,7,.14);
   for(let j=0;j<n;j++){
     let t=j*2.39,rad=w*rnd(.32,.88),d=w*rnd(.16,.446);
     orb(x+rad*cos(t),y+(w-rad)*rnd(.4,1.23),z+rad*sin(t),d,d*rnd(.86,1.31),d,a,b,0,8,5,.136)
   }
 }
 function menhir(x,y,z,w,h,lean=0){
   let s=rnd(-.34,.32);
   const side=(ice||dune)?(dune?p.bark:p.mint):p.stone;
   profile(x,y,z,[[-.52,w,w],[h*.17,w,w*.94],[h*.61,w*.93,w*.83,lean*h*.4],[h*.84,w*.91,w*.8,lean*h],
    [h*.95,w*.76,w*.72,lean*h],[h,w*.47,w*.42,lean*h],[h,.01,.01,lean*h]],side,ice?p.cliff:dune?p.ridge:p.slate,8,13,.095,s);
   collider(x,z,w,y-1,y+h);
   if(abs(lean*h)>.16)collider(x+lean*h*.7*cos(s),z+lean*h*.7*sin(s),w*.94,y+.25*h,y+h);
   if(!ice&&!dune){
     let t=rnd(.48,1.47);
     for(let j=0;j<22;j++){
       let u=t+j*.201+sin(j*.64)*.25,l=rnd(.052,.27)*w,b=h*(j/35);
       orb(x+cos(u)*w*.94+lean*b,y+b,z+sin(u)*w*.91,l,l*1.1,l,p.moss,p.turf,0,7,4,.11)
     }
   }
 }
 function plume(x,y,z,h,amt=3){
   for(let j=0;j<amt;j++){
     let l=rnd(.68,1.12)*h,th=j*2.4+x,u=.292*l*cos(th),v=.292*l*sin(th);
     tube([[x,y,z,.016],[x+u*.27,y+l*.57,z+v*.27,.011],[x+u,y+l,z+v,.006]],p.straw,p.stain,0,4,3,.025,l*.15);
     for(let i=0;i<16;i++){
       let f=i/16,a=th+i*2.3999,r1=(sin(pi*f)*.036+.009)*l;
       let X=x+u*(.85+f*.41),Y=y+l*(.91+f*.31),Z=z+v*(.85+f*.41);
       blade(X,Y,Z,a,l*rnd(.06,.139),r1*1.53,r1*.43,p.straw,p.stain,0,0,3,.132);
       for(let k=tags.length-4;k>=tags.length-12*4;k-=4)tags[k+2]=l*.15
     }
   }
 }
 function spores(x,y,z,h,n=7){
   for(let j=0;j<n;j++){
     let t=j*2.4,f=rnd(0,h),l=h*rnd(.22,.94),w=l*rnd(.32,.66),X=x+cos(t)*f,Z=z+sin(t)*f;
     let H=y+l;
     if(!j&&H+oy>.1)feedingSite('fungus',X,H+.27*l,Z,w);
     tube([[X,y-.076,Z,l*.126],[X+.04,y+l*.5,Z,l*.05],[X,H,Z,l*.097]],p.wood,p.slate,2,6,2,.04);
     profile(X,H,Z,[[-.076*l,.002],[-.081*l,w*.7],[-.02*l,w],[l*.212,w*.89],[l*.359,w*.45],[l*.395,.003]],j%4?p.petal:p.light,j%4?p.red:p.straw,7,10,.105);
     for(let i=0;i<4;i++){
       let a=i*2.399,w1=w*.62;orb(X+cos(a)*w1,H+.304*l,Z+sin(a)*w1,.11*w,.056*l,.11*w,p.wood,p.petal,7,5,3)
     }
   }
 }
 function flora(){
   reset(232);
   let vigor=.33+.67*g;
   for(let i=0;i<25;i++){
     let a=TAU*i/25,d=rnd(2.72,3.46),x=d*sin(a),z=d*cos(a);
     if(z>1.4&&abs(x)<2.84)continue;
     const y=at(x,z);
     if(i%3===0)mound(x,y,z,rnd(.21,.48)*vigor,pick([0,1,2]),6);
     if(i%2===0)agave(x,y,z,rnd(.35,.97)*vigor,1,10);
     if(i%4===0)spores(x,y,z,.37*vigor);
     if(i%6===0)plume(x,y,z,rnd(.56,1.18)*vigor,3)
   }
   if(!dune&&!ice){mound(-1.38,.283,-.47,.42,1,6);spores(-.68,.296,.49,.51,7);agave(.99,.28,-2,.71,0)}
   flush(group,'The inner sanctuary');
   for(let sector=0;sector<12;sector++){
    for(let i=0;i<36;i++){
      reset(6401+sector*42+i);
      const t=(sector+r())*TAU/12,d=8.26+pow(r(),1.62)*17.1,x=sin(t)*d,z=cos(t)*d;
      if(abs(x)<3.3&&z>0&&z<20.3||d>18.4||geo.track(x,z)<2.46&&d>8.1)continue;
      let y=at(x,z)-.05,h=rnd(.61,2.47)*vigor;
      if(z>0&&z<19&&abs(x)<8.4)h*=sat((abs(x)-2.81)*.35,.19,1)*.67;
      let j=r();
      if(dune||ice){
         if(j<.32)shards(x,y,z,h*rnd(.68,1.98),3);
         else if(j<.66)rock(x,y,z,h*.62,h*rnd(.41,.83),h*.63,ice?p.stone:p.red,ice?p.slate:p.wine);
         else if(j<.76)plume(x,y,z,h*.86,2);
         else if(j<.93)agave(x,y,z,h*.69,pick([1,2,3]),8);
         continue
      }
      if(j<.29)agave(x,y,z,h,pick([0,1,2,2,3]),11);
      else if(j<.56)mound(x,y,z,h*.87,pick([0,0,1,2,3]),5);
      else if(j<.64)plume(x,y,z,h*1.23,2);
      else if(j<.77)spores(x,y,z,h*.37,5);
      else if(j<.96)rock(x,y,z,h*.67,h*.46,h*.51,p.slate,p.ridge);
      else if(d>15&&(abs(x)>9||z>21))menhir(x,y,z,h*.49,h*2.13,rnd(-.09,.09))
    }
    flush(group,'Understorey / '+sector)
   }
   // Submerged standing stones, framing flora and a spiralling tide line.
   for(let s of [-1,1]){
     let x=s*7.44,z=1.12,y=at(x,z);
     if(ice||dune){shards(x,y,z,5.3,6);shards(s*4.4,at(4.4,10),10,1.92,6);continue}
     menhir(x,y,z,s===1?.88:.66,s===1?4.76:4.03,-.025*s);
     mound(x-.54*s,y,z+.67,1.12,0);
     for(let i=0;i<3;i++){
       let X=s*(5.69+i*1.73),Z=-6.99+i*.74;
       if(geo.track(X,Z)<2.52){X+=s*1.46;Z-=.61}
       agave(X,at(X,Z),Z,rnd(2.42,3.94),i%2,17);
       mound(X*.88,at(X*.88,Z-.8),Z-.8,geo.track(X*.88,Z-.8)<2.2?.61:1.72,pick([0,2]))
     }
     for(let i=0;i<4;i++){
       let X=s*(6.57-i*.64),Z=6.63+i*.886;
       agave(X,at(X,Z),Z,(1.8-i*.24)*vigor,2,15)
     }
     let X=s*3.77,Z=9.83,Y=at(X,Z);
     spores(X,Y,Z,.86*vigor,9);spores(X*.715,at(X*.715,Z+1.23),Z+1.23,.42*vigor,7);
     plume(X-.37*s,Y,Z+.16,2.06*vigor,4);
     plume(X-.93*s,Y,Z-.66,1.89*vigor,2);
     agave(s*4.82,at(s*4.82,10.8),10.8,2.49*vigor,3,17);
     agave(s*3.85,at(s*3.85,11.38),11.38,1.12*vigor,2,13)
   }flush(group,'Border of the shallows')
 }
 function grasses(){
   for(let j=0;j<8;j++){
     reset(j*13+741);
     for(let i=0;i<153;i++){
       let d=i<42?rnd(.91,3.53):rnd(8.18,17.5),t=(j+r())*TAU/8,x=d*sin(t),z=d*cos(t),y=at(x,z);
       let l=(.36+.64*g)*rnd(.072,.313)*(d<4?.46:1);
       if(d<4||i%2===0)shadowPatch(x,y+.004,z,l*.91,l*.42,p.under,.94);
       for(let i=0;i<3;i++){
          let X=x+l*rnd(-.58,.58),Z=z+l*rnd(-.48,.48);
          blade(X,y-.019,Z,rnd(0,TAU),l*rnd(.42,1.46),l*.59,l*.106,i%2?p.lawn:p.moss,p.under,0,.095,2,.1)
       }
     }
     flush(group,'Hair grass / '+j)
   }
 }



   // Dust motes occupy a volume. Only the optical glow is drawn as a point.
   function sporesInAir(){
      reset(8627);
      const a=[],b=[];
      if(rec.type==='life'){
         for(let i=0;i<(id===4?112:54);i++){
            let x=rnd(-8,8),z=rnd(-8,8),y=max(at(x,z),-.18)+.23+r()**1.72*7;
            if(hypot(ox+x,oz+z)<17)continue;
            a.push(ox+x,y,oz+z);b.push(rnd(1,800),r()*TAU,rnd(.37,1.28))
         }
         if(!a.length)return
      }else for(let i=0;i<800;i++){
         let d=i%4===0?rnd(11,36):rnd(.82,12.38),theta=r()*TAU,x=d*sin(theta),z=d*cos(theta),y=at(x,z)+.35+r()**1.61*(i%4===0?9:5.56);
         a.push(x,y,z);b.push(i,r()*TAU,rnd(.44,1.47));
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
      geo.setAttribute('individual',new T.Float32BufferAttribute(b,3));
      const lum=airMat||(airMat=new T.ShaderMaterial({
        uniforms:U,transparent:true,depthWrite:false,blending:T.CustomBlending,
        blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
        vertexShader:common+`
          attribute vec3 individual;uniform float count;varying float glow;
          void main(){
             float i=individual.y,t=clock*(.36+wind*.35);
             vec3 p=position+vec3(.41*sin(i+t),.29*sin(i*3.71+t*.84),.53*cos(i*1.9+t));
             if(biota.z>0.)p.y=mix(p.y,mod(p.y-clock*.28,9.),biota.z);
             vec4 v=viewMatrix*vec4(p,1.);
             gl_PointSize=clamp(individual.z*screenRes.y*.32/max(.2,-v.z),4.,103.);
             glow=(.48+.46*sin(3.3*i+t*1.85))*smoothstep(.45,2.5,-v.z)*(1.-smoothstep(13.,32.,length(cameraPosition-p)))*step(individual.x+.5,count);
             glow*=1.+.37*biota.z;
             gl_Position=projectionMatrix*v;
          }`,fragmentShader:common+`
          varying float glow;
          void main(){
             float r=length(gl_PointCoord-.5);
             float f=exp(-r*r*16.)*.29+1.09*(1.-smoothstep(.042,.098,r));
             gl_FragColor=vec4(c_light,glow*f);
          }`}));
      rec.air=new T.Points(geo,lum);rec.air.name='Suspended pollen'
   }
   function arbor(){
     if(dune||ice||id===6||id===7)return;
     // Overhanging fronds on the crest of the hill.
     for(let sign of [-1,1]){
       reset(sign*6629);
       let x=sign*5.1,z=12.04;
       const anchors=[[x,at(x,z)-.57,z,.72],[x*.95,3.47,z+.58,.49],[x*.85,5.03,z+.41,.39],[x*.7,5.57,z-.48,.264],[x*.43,6.2,z-1.67,.073]];
       tube(anchors,p.under,p.dark,5,11,4,.12);
       collider(x,z,.76);
       for(let i=0;i<7;i++){
         let a=rnd(.53,.86)*x,X=a+sign*.37,Z=z+rnd(-.76,.48),Y=5.41+(4-abs(a))*.4;
         for(let j=0;j<13;j++){
           let b=TAU*j/13;
           blade(X,Y,Z,b,rnd(-1.14,-.41),rnd(.31,1.41),rnd(.096,.249),i%2?p.under:p.deep,p.ink,0,.11,6,.21)
         }
         let H=Y-rnd(1.13,2.63);
         tube([[X,Y,Z,.019],[X-.21,Y-.53,Z+.16,.011],[X-.09,H,Z+.09,.004]],p.under,p.dark,0,5,4,.03,.091);
         orb(X-.09,H,Z+.09,.023,.043,.024,p.light,p.straw,3,6,4,.1,.091)
       }
     }
     // The upper canopy remains visible when the visitor turns back up the hill.
     reset(7731);
     for(let s of [-1,1]){
       let X=s*2.19;
       tube([[X,6.2,10.37,.075],[X*.96,6.34,10.11,.063],[X*.75,6.56,10.04,.022],[X*.61,6.84,10.09,.002]],p.under,p.ink,5,8,4,.066);
       for(let j=0;j<12;j++){
         let u=j/12;
         blade(X*(1-.27*u),6.26+.36*u,10.34-u*.26,2.399*j,rnd(.25,.77),rnd(.43,1.31),rnd(.082,.18),p.deep,p.ink,0,.07,6,.19)
       }
       for(let j=0;j<11;j++){
         let a=TAU*j/11;
         blade(X,6.203,10.37,a,rnd(-.41,-.14),rnd(.39,.88),rnd(.063,.13),p.under,p.ink,0,.08,6,.11)
       }
     }
     flush(group,'Vault · hanging epiphytes')
   }
   function antenna(x,y,z,h,n=5){
     for(let i=0;i<n;i++){
        let a=2.399*i,d=rnd(.16,.66)*h,c=cos(a)*d,k=sin(a)*d,l=h*rnd(.51,1.15),w=l*.028;
        let X=x+c,Y=y+l,Z=z+k;
        tube([[x,y-.06,z,w*1.76],[x+.76*c,y+l*.49,z+.76*k,w],[X,Y,Z,w*.43],[X-.18*c,Y+.12*l,Z-.18*k,w*.13]],p.wood,p.slate,2,6,5,.1,.063);
        orb(X,Y-.051*l,Z,w*.97,w*2.67,w*.91,p.light,p.straw,3,7,6,.11,.051,a,.096);
        for(let j=0;j<3;j++)blade(X,Y-.134*l,Z,j*TAU/3+a,w*5.5,w*1.52,w*.66,p.wood,p.slate,2,.066,4,.1)
     }
   }


   function shards(x,y,z,h,n,core=false){
      for(let i=0;i<n;i++){
         let t=i*2.399+cos(z),f=cos(t),a=sin(t),d=i/n,s=h*(i?.27+.54*(1-d):1)*rnd(.73,1.14);
         let w=s*rnd(.079,.18),q=h*.29*d,X=x+f*q,Z=z+a*q,slant=(.06+.53*d)*s;
         let col=ice?pick([p.stone,p.flower,p.foam]):pick([p.bark,p.dark,p.red,p.wine]);
         profile(X,y,Z,[[-.17,w*1.14,w],[.32*s,w,.77*w,slant*.3],[.71*s,w*.8,w*.62,slant*.71],[.867*s,w*.63,w*.57,slant*.82],[s,.002,.005,slant,0,1.53]],col,ice?p.red:p.dark,8,5,.113,t);
         const line=ice?p.mint:p.petal;
         if(i===0||core)cane(X-a*w*.73+f*slant*.32,y+s*.3,Z+f*w*.73+a*slant*.32,X-a*w*.51+f*slant*.79,y+s*.8,Z+f*w*.51+a*slant*.79,w*.072,.013,line,p.red,3,4);
         if(s>.93)collider(X+.27*slant*f,Z+.27*slant*a,w,y-.2,y+s);
      }
   }
   function orbitBand(cx,cy,cz,radius,width,col,shade,k=2,angle=0,tilt=0,start=0,sweep=TAU){
      const pts=[];
      const N=ceil(sweep*11);
      for(let j=0;j<=N;j++){
         const t=start+j*sweep/N,X=radius*cos(t),Y=radius*sin(t);
         pts.push([cx+cos(angle)*X+sin(angle)*Y*sin(tilt),cy+Y*cos(tilt),cz-sin(angle)*X+cos(angle)*Y*sin(tilt),width])
      }
      tube(pts,col,shade,k,6,1,.01)
   }
   function duneTemple(){
     reset(94);
     const y=3.72;
     for(let j=0;j<17;j++){
       const a=j*TAU/17,x=3.31*sin(a),z=3.31*cos(a);
       if(z>1.52)continue;
       const h=1.21+rnd(.15,.8)+.89*(.5-.5*cos(a));
       menhir(x,.17,z,.31,h,-sin(a)*.124);
       orb(x-h*sin(a)*.124,.35+h,z,.089,.093,.094,p.straw,p.red,3)
     }
     for(let j=0;j<3;j++)orbitBand(0,y,0,1.45+j*.57,j===1?.04:.012,p.light,p.wine,3,.16,.19-j*.15);
     orbitBand(0,y,0,1.99,.071,p.dark,p.wine,5,.42,1.78);
     orbitBand(0,y,0,1.68,.037,p.wood,p.red,2,.16,-.51);
     for(let j=0;j<31;j++){
        let a=j*TAU/31,r=2.87+sin(j*31)*.14,l=.18+rnd(.04,.41),w=rnd(.132,.256);
        let x=cos(a)*r,z=-x*.159,Y=y+r*sin(a);
        orb(x,Y,z,w,l,w*1.12,p.barkHi,p.ink,5,6,4,.22,0,0,pi*.5-a);
        if(j%3===0)cane(x,Y,z,x+.72*cos(a),Y+.72*sin(a),z,.041,.003,p.wood,p.petal,3);
     }
     orb(0,y,0,1.09,1.09,1.09,p.bark,p.ink,5,31,22,.019);
     orbitBand(0,y,0,1.143,.037,p.light,p.red,3,.15);
     for(let j=0;j<59;j++){
       let a=j*TAU/59,r=1.259,w=j%5?.016:.056;
       orb(r*cos(a),y+r*sin(a),0,w,w,w,p.light,p.red,3,6,4);
     }
     for(let j=0;j<24;j++){
       const t=j*2.394,w=rnd(.09,.25),d=rnd(.8,1.78);
       cane(cos(t)*d,.23,sin(t)*d,cos(t)*d*.78,.23+rnd(.09,.91),sin(t)*d*.78,w,.006,p.wood,p.wine,2,7)
     }
     flush(group,'The floating eclipse · phase rings and tide markers')
   }
   function ribs(){
     reset(4866);
     // A hollow, weathered spiral. Both ends of the ossuary are open.
     for(let j=0;j<9;j++){
       let z=(j-4)*.72,f=j/8,r=.38+.6*sin(.36+f*2.35)+.19*f;
       let c=.75*sin(f*3.6)-.39;
       for(let k of [-1,1]){
          let h=(5.46+.56*sin(f*5))*r,b=.25+.17*cos(j*14.3);
          let tooth=(k===1?f>.21:f<.81)&&j!==3;
          let a=[[c+k*r*1.31,.1,z,.25*r],[c+k*r*2.14,1.23*r,z-.14,.294*r],[c+k*r*2.32,h*.57,z-.39,.212*r],[c+k*r*2.24,h*.71,z-.5,.16*r],[c+k*r*1.77,h*.894,z-.6,tooth?.152*r:.034]];
          if(tooth)a.push([c+k*r*.89,h*.984,z-.91,.104],[c-k*r*.32,h,z-1.22,.012]);
          tube(a,p.stone,p.slate,8,13,4,.138);
          collider(c+k*r*2.05,z-.11,.39,.1,h*.71);
          for(let i=0;i<7;i++){
             let [x,y,Z,w]=a[1+i%3],q=w*rnd(.21,.74);
             orb(x+b*r*cos(i),y+.2*sin(i*3.45),Z+b*r*sin(i),q,q*.69,q,p.red,p.wine,7,7,4)
          }
       }
     }
     for(let i=0;i<17;i++){let a=i*2.39;spores(1.23*cos(a),.28,2.75*sin(a),rnd(.23,1.12),4)}
     flush(group,'Fossil · articulated ribs and cinnabar lichen')
   }
   function willow(x,y,z,h){
     reset(252);
     for(let i=0;i<6;i++){
       const a=TAU*i/6,d=rnd(1.6,2.41),X=d*cos(a),Z=d*sin(a),L=h*rnd(.71,1.19),x1=x+X,z1=z+Z;
       const fork=[[x1,y-.34,z1,.48],[x+X*.81,y+.74,z+Z*.8,.39],[x+X*.41,y+2.34,z+Z*.44,.31],[x+.32*X,y+L*.77,z+.22*Z,.23],[x+X*.72,y+L*.92,z+.7*Z,.18],[x+1.47*X,y+L,z+1.47*Z,.037]];
       tube(fork,p.wood,p.bark,2,12,6,.21);collider(x+X*.68,z+Z*.69,.51);
       for(let j=0;j<4;j++){
          let t=j*2.399,u=rnd(.44,1.52),xx=x+X*1.24+u*cos(t),zz=z+Z*1.24+u*sin(t),yy=y+L+.21*sin(t*42)-.4;
          tube([fork[4],[xx*.86,yy-.15,zz*.86,.132],[xx,yy,zz,.043]],p.wood,p.bark,2,7,3,.092);
          mound(xx,yy-.39,zz,u*.67,pick([0,2,4]),4);
          for(let m=0;m<4;m++){
             const a=m*2.4,b=rnd(.04,.72)*u,k=xx+cos(a)*b,n=zz+sin(a)*b,dy=L*rnd(.19,.66);
             tube([[k,yy,n,.044],[k-.12,yy-.55*dy,n+.11,.032],[k-.056,yy-dy,n,.014]],p.moss,p.under,0,4,3,.09,.28);
             for(let j=0;j<9;j++){
               let v=j/9,w=rnd(.035,.112);
               orb(k-.12*sin(pi*v),yy-v*dy,n+sin(pi*v)*.1,w,w*1.96,w,j%4?p.mint:p.straw,p.under,0,4,3,.17,v*.28,t+j*.89,.68)
             }
             orb(k-.056,yy-dy,n,.041,.14,.041,p.light,p.red,3,5,3,.19,.28)
          }
       }
       flush(group,'Cathedral · hanging gardens '+i)
     }
   }
   function bell(x,y,z,size,index,nightMode=false){
      const bell=new T.Group();group.add(bell);bell.name=nightMode?'Lantern bladder':'Sky medusa';
      bell.position.set(x,y,z);bell.scale.setScalar(size);
      const lit=nightMode?p.light:p.wood,A=nightMode?p.straw:p.petal,B=nightMode?p.flower:p.red;
      let ribs=nightMode?8:17;
      // Underside, rolled lip, bell and cap are one continuous surface.
      profile(0,0,0,[[-.23,.001],[-.27,.68],[-.13,1.18],[.04,1.34],[.27,1.23],[.68,1.05],[.98,.78],[1.23,.25],[1.28,.001]],A,B,7,ribs*2,.036);
      orb(0,-.25,0,.64,.31,.64,nightMode?p.light:p.straw,p.petal,3,14,7,.07);
      for(let j=0;j<ribs;j++){
         let a=TAU*j/ribs,c=cos(a),s=sin(a),w=rnd(.013,.034);
         let Y=rnd(.67,1.86);
         tube([[c*.02,1.29,s*.02,w],[c*.77,1,s*.77,w],[c*1.147,.53,s*1.147,w],[c*1.336,.064,s*1.336,w],[c*1.21,-.13,s*1.21,w]],lit,p.red,7,5,2,.01);
         orb(c*1.22,-.139,s*1.22,.117,.102,.119,j%3?p.petal:p.straw,p.red,7,7,4,.07);
         const l=j%4===0?2.14:Y;
         tube([[c*1.21,-.128,s*1.21,w],[c*1.28,-.32,s*1.28,w*.86],[c*.96,-.56*l,s*1.21,w*.59],[c*1.07+.04,-l,s*1.16,w*.26]],lit,B,2,4,4,.04,.361);
         if(j%3===0)orb(c*1.07+.04,-l,s*1.16,.047,.081,.047,p.light,p.red,3,6,4,.11,.36);
         if(!nightMode&&j%2)tube([[c*.41,-.21,s*.41,.121],[c*.49,-.8,s*.57,.104],[c*.23+.11,-1.27,s*.32,.073],[c*.32,-1.58,s*.33,.015]],p.flower,p.wine,7,8,4,.23,.19)
      }
      pinPattern(flush(bell,'Radial canals · trailing silk'),size);
      movers.push(t=>{
         const k=t*.33+index*3.419;
         bell.position.y=y+size*.158*sin(k*1.7);bell.position.x=x+size*.21*sin(k*.71);
         bell.rotation.set(.05*cos(k),k*.21,.09*sin(k));
         bell.scale.set(size*(1+.037*sin(k*3)),size*(1-.061*sin(k*3)),size*(1+.037*sin(k*3)))
      })
   }
   function flotilla(){
      reset(2106);
      if(!night)bell(-.21,4.46,.03,1.81,0);
      for(let j=0;j<(night?11:6);j++){
        let a=j*2.399,d=rnd(night?3.1:7.6,night?13:24);
        let x=cos(a)*d,z=sin(a)*d;
        if(z>5&&abs(x)<3.8)continue;
        let y=night?rnd(1.17,5.76):rnd(3.28,10.4);
        let h=night?rnd(.087,.34):rnd(.46,1.72);
        bell(x,at(x,z)+y,z,h,j+1,night)
      }
      if(!night)for(let j=0;j<7;j++){let t=j*TAU/7;antenna(cos(t)*2.08,.27,sin(t)*2.08,rnd(.52,1.89))}
      flush(group,'Touch sensitive pistils')
   }
   function reedGrove(){
      reset(713);
      for(let j=0;j<21;j++){
         let t=j*TAU/55,d=rnd(8.38,15.2),x=d*cos(t),z=d*sin(t);
         if(z>3&&abs(x)<5)continue;
         plume(x,at(x,z),z,rnd(1.5,4.53),4)
      }
      for(let j=0;j<6;j++){
         let a=j*2.4,d=rnd(.64,2.56),x=d*cos(a),z=d*sin(a),y=.28,h=rnd(2.6,5.62),u=cos(a)*h*.21,e=sin(a)*h*.21;
         let X=x+u,Y=y+h,Z=z+e;
         tube([[x,y-.074,z,.114],[x-u*.51,y+h*.49,z-e*.41,.076],[X,Y,Z,.034]],p.wood,p.under,2,9,8,.09);
         orb(X,Y,Z,.25,.73,.24,p.straw,p.flower,7,12,9,.15);
         for(let k=0;k<74;k++){
           let t=k*2.399,v=1-k/37,w=sqrt(1-v*v),c=cos(t)*w,s=sin(t)*w,l=rnd(.69,1.35);
           let xf=X+c*l,yf=Y+v*l*1.04,zf=Z+s*l;
           cane(X,Y,Z,xf,yf,zf,.016,.009,p.wood,p.stain,2,4,.16);
           orb(xf,yf,zf,.079,.154,.084,k%4?p.straw:p.wood,k%6?p.flower:p.stain,7,6,4,.18,.16,t,1.52-v*1.31)
         }
      }
      flush(group,'Pollen clocks')
   }
   // Gliding in the upper air. Each animal has a curved mantle, flexible
   // swept fins and a whip tail. Flex is evaluated in the local frame.
   function gliders(){
     if(ice)return;
     reset(15319);
     for(let j=0;j<8;j++){
       let g1=new T.Group();g1.name='Sailfin '+(j+1);
       let size=(dune||id===6?1.25:.86)*rnd(.71,1.35);
       let radius=(j<4?13:22)+rnd(-1.1,1.6);
       let y=(j<4?9.48:12.3)+rnd(-.68,1.08);
       let angle=j<4?j*.156-.76:1.98+j*.161;
       g1.scale.setScalar(size);group.add(g1);
       orb(0,0,0,.184,.101,.49,p.ridge,p.dark,5,9,6,.04);
       // Pointed rostrum and a pale, bifurcated tail.
       for(let k of [-1,1]){
         tube([[.08*k,0,-.2,.054],[.17*k,.025,-.43,.017],[.19*k,.048,-.65,.002]],p.straw,p.stain,0,5,3,.04);
         tube([[.061*k,0,.32,.032],[.067*k,.021,.66,.018],[.018*k,.14,1.06,.01],[.119*k,-.03,rnd(1.31,1.9),.001]],p.wood,p.ridge,0,4,4,.04,.13);
         const a=C(j%2?p.barkHi:p.range),b=C(p.ink),n=instance(),i0=positions.length/3;
         for(let i=0;i<=14;i++){
            const u=i/14,q=sin(pi*u);
            let X=k*(.067+1.24*u),Y=.162*q+.087*u,Z=.37*u*u;
            for(let t=-2;t<=2;t++){
              let v=t/2,dx=.281*(1-u)+q*.097;
              vert(X,Y+.044*(1-v*v),Z+v*dx,a,b,9,n,u*u,.82+.3*abs(v))
            }
         }
         strip(i0,5,14,k<0,false)
       }
       pinPattern(flush(g1,'Swept fins'),size);
       movers.push(t=>{
         const a=angle+t*(j<4?.096:.06),r=radius+.72*cos(t*.25+j*2.1);
         g1.position.set(r*sin(a),y+.5*sin(t*.46+j*.55),-r*cos(a));
         g1.rotation.set(.05*sin(t*.55+j*.54),-pi*.5-a,.15*sin(t*.26+j*.36),'YXZ')
       })
     }
   }
   function lichen(){
      reset(255);
      if(ice||dune)return;
      for(let sign of [-1,1]){
         let x=7.44*sign,z=1.12,w=sign===1?.88:.66;
         let y=at(x,z);
         for(let j=0;j<32;j++){
            let h=.68+.08*j+.1*cos(j*12.92),a=pi*.5+sign*(.65*sin(j*.31)+.29*cos(j*2.71)),d=.83*w;
            let X=x+d*cos(a)-.019*sign*h,Z=z+d*sin(a);
            let r=w*(.13+.063*sin(j*2.319)+.104*cos(j*2.471));
            orb(X,y+h,Z,r,r*.97,r,pick([p.turf,p.moss,p.moss,p.mint]),p.under,0,8,5,.133)
         }
      }
      // Colonies on the lit side of the nearest arch
      if(id!==6&&id!==7){
        for(let [x,y,z] of [[-9.48,4.5,-.88],[-8.74,6.36,-1.08],[9.13,4.68,-1.31],[6.12,8.8,-3.14],[-5.4,8.81,-3.37]]){
          for(let i=0;i<13;i++){
             let a=2.399*i,d=.15*sqrt(i),w=rnd(.092,.285),X=x+d*cos(a),Y=y+d*sin(a),Z=z+sin(i*2.37)*.21;
             let c=pick([p.red,p.stain,p.stain,p.stain]);
             tube([[X,Y,Z-.77,.106],[X,Y,Z,w*.91],[X+.053,Y+.057,Z+.26,w*.6]],c,p.bark,5,7,2,.12);
             orb(X+.068,Y+.053,Z+.21,w,w*.81,w*.84,c,p.bark,5,8,5,.21)
          }
        }
      }
      flush(group,'Stone gardens · crusts and lichens')
   }



   // Shared world-space samples on both edges, including a ring of extra
   // heights for central differences. Neighbouring tiles meet with equal normals.
   function soil(){
     const n=16,N=n+1,a=[],wet=[],tint=[],waterVerts=[],height=[];
     const step=tileSize/n;
     for(let j=-1;j<=n+1;j++){
       const row=[];
       for(let i=-1;i<=n+1;i++){
         let x=i*step-8,z=j*step-8;
         const c=geo.at(ox+x,oz+z);row.push(c.y);
         if(i<0||j<0||i>n||j>n)continue;
         const lit=geo.color(c.w,'light'),shade=geo.color(c.w,'dark'),sand=geo.color(c.w,'sand');
         for(let l=0;l<3;l++){
           lit[l]=mix(lit[l],sand[l],.41*c.trail);
           shade[l]=mix(shade[l],sand[l],.22*c.trail)
         }
         let amp=1+.085*sin(c.x*1.39+sin(c.z*1.56))+.074*sin(c.z*2+c.x);
         vert(x,c.y,z,lit,shade,1,.09375,0,amp);
         height.push(c.y);waterVerts.push(x,0,z);tint.push(...geo.color(c.w,'water'));
       }
       a.push(row)
     }
     for(let j=0;j<n;j++)for(let i=0;i<n;i++){
       const k=j*N+i;
       const tri=[k,k+N,k+1,k+N,k+N+1,k+1];
       index.push(...tri);
       if(min(height[k],height[k+1],height[k+N],height[k+N+1])<.012)wet.push(...tri)
     }
     const mesh=flush(group,'Alluvial ground'),nor=mesh.geometry.attributes.normal;
     for(let j=1;j<=N;j++)for(let i=1;i<=N;i++){
       const dx=a[j][i-1]-a[j][i+1],dz=a[j-1][i]-a[j+1][i],d=1/hypot(dx,dz,2*step);
       nor.setXYZ((j-1)*N+i-1,d*dx,2*step*d,d*dz)
     }
     if(wet.length){
       const g=new T.BufferGeometry();
       g.setAttribute('position',new T.Float32BufferAttribute(waterVerts,3));
       g.setAttribute('tint',new T.Float32BufferAttribute(tint,3));g.setIndex(wet);g.computeBoundingSphere();
       const m=rec.water=new T.Mesh(g,waterMat);m.name='Tidal flats';m.position.set(ox,0,oz);m.updateMatrixWorld()
     }
   }
   function taper(x,y,z,h,w,k=0){
     let lean=rnd(-.19,.19)*h;
     profile(x,y-.38,z,[[0,w],[h*.26,w*.89,w],[.51*h,w*.68,w*.71,lean*.54],[.84*h,w*.83,w*.89,lean],[h*.98,w*.64,w*.69,lean],[h,.001,.001,lean]],k?p.cliff:p.ridge,p.dark,8,10,.156);
     collider(x,z,w*.93,y-.31,y+h);
     for(let j=0;j<5;j++){
       let t=2.39*j,X=x+lean+w*.54*cos(t),Z=z+w*.47*sin(t);
       blade(X,y+h*.93-.39,Z,t,rnd(.48,1.42),.46,.21,p.turf,p.dark,0,.081,3,.08)
     }
   }
   function weatherTree(x,y,z,h,t){
     const left=cos(t),back=sin(t),a=.26,b=.07;
     tube([[x,y-.34,z,.115*h],[x+.07*h*left,y+h*.26,z+.07*h*back,.073*h],[x-.051*h*left,y+h*.69,z-.051*h*back,.039*h],[x+.11*h*left,y+h,z+.11*h*back,.015*h]],p.wood,p.bark,2,7,3,.159);
     collider(x,z,.105*h,y-.3,y+h);
     for(let i=0;i<6;i++){
       let u=t+i*2.39,d=rnd(.21,.41)*h,c=d*cos(u),b=d*sin(u),X=x+c,Z=z+b,Y=y+rnd(.72,1.09)*h,w=rnd(.106,.225)*h;
       tube([[x,y+.51*h,z,.044*h],[x+c*.52,y+.685*h,z+b*.56,.033*h],[X,Y,Z,.005*h]],p.wood,p.stain,2,5,2,.143);
       orb(X,Y,Z,w,w*.59,w*.87,p.flower,p.wine,7,8,5,.22,.07);
       for(let j=0;j<3;j++){
         let f=X+w*cos(j*2.39)*.68,k=Z+w*sin(j*2.39)*.68,end=Y-rnd(.91,2.52)*w;
         cane(f,Y,k,f+.05,end,k,w*.036,.009,p.red,p.ink,0,4,.12);
         orb(f+.05,end,k,w*.102,w*.249,w*.101,p.petal,p.red,7,5,3,.17,.12);
       }
     }
   }
   function fanCoral(x,y,z,h,rot){
     const c=cos(rot),u=sin(rot);
     for(let i=-3;i<=3;i++){
       const f=i/3,a=x+h*.52*f*c,b=z+h*.52*f*u,l=h*(1-.49*f*f)*rnd(.72,1.13);
       tube([[x,y-.26,z,h*.096],[x+.47*(a-x),y+.32*l,z+.47*(b-z),h*.057],[a,y+.59*l,b,h*.046],[a+.06,y+l,b+.08,h*.016]],p.flower,p.wine,7,6,2,.16,.09);
       for(let j=0;j<2;j++){
          const t=rot+.61*(j-.5),d=(j?1:-1)*h*.136,X=a+d*cos(t),Z=b+d*sin(t);
          tube([[a,y+.69*l,b,h*.031],[X,y+.76*l,Z,h*.023],[X,y+.96*l,Z,h*.011]],p.petal,p.wine,7,5,2,.11,.08);
          orb(X,y+.96*l,Z,h*.032,h*.061,h*.032,p.straw,p.wood,3,5,3,.12,.08)
       }
     }
     if(h>1.3)collider(x,z,h*.19,y-.18,y+h)
   }
   function longReed(x,y,z,h,k=8){
     for(let j=0;j<k;j++){
        let a=j*2.39,w=h*.032,d=h*rnd(.04,.28),X=x+d*cos(a),Z=z+d*sin(a),Y=y+h*rnd(.68,1.2);
        cane(x,y-.18,z,X,Y,Z,.019,.008,p.lawn,p.deep,0,4,.133);
        orb(X,Y,Z,w,w*3.87,w,j%4?p.straw:p.petal,p.stain,7,5,4,.14,.13,a,.21)
     }
   }
   function woodland(){
      const scale=.43+.57*g;
      // Reserve a glade even when this patch is loaded before its inhabitants.
      const clearings=[];
      for(let j=rec.j-1;j<=rec.j+1;j++)for(let i=rec.i-1;i<=rec.i+1;i++){
         const a=designColony(geo,i,j,true);
         if(a&&abs(a.X-ox)<14&&abs(a.Z-oz)<14)clearings.push(a)
      }
      for(let i=0;i<29;i++){
         reset(i+32);
         let x=rnd(-8,8),z=rnd(-8,8),X=x+ox,Z=z+oz,c=geo.at(X,Z),y=c.y;
         let radius=hypot(X,Z);
         if(radius<18.53||c.d<5.4||c.track<1.74)continue;
         if(clearings.some(a=>hypot(X-a.X,Z-a.Z)<(i<2?5.16:2.96)))continue;
         let w=r(),kind=0;while(kind<7&&w>c.w[kind]){w-=c.w[kind];kind++}
         p=palettes[kind];
         let v=r(),h=rnd(.53,2.46)*scale,t=TAU*r();
         if(i<2&&c.track>5&&c.d>11){
            let s=rnd(3.9,11.4);
            if(kind===5||kind===1)shards(x,y,z,s,3);
            else if(kind===6)fanCoral(x,y,z,h*2.8,t);
            else if((kind===4||kind===0)&&i===1)weatherTree(x,y,z,s*.72,t);
            else if(kind===3||kind===7){
               taper(x,y,z,s,1.39,1);
               for(let j=0;j<7;j++){
                  let u=j*2.39,L=s*rnd(.13,.58);
                  blade(x,y+s-.72,z,u,.68,3.12,.63,p.moss,p.under,0,.13,6,.86);
                  cane(x+cos(u),y+s-.81,z+sin(u),x+cos(u),y+s-L,z+sin(u),.059,.013,p.turf,p.under,0,5,.18)
               }
            }else taper(x,y,z,s,rnd(1.27,3.08),i%2)
            continue
         }
         if(y<-.08){
            if(kind===6&&v<.31)fanCoral(x,y,z,h+.84,t);
            else if(v<.66)longReed(x,y,z,h+.68,4);
            else orb(x,.013,z,h*.23,.026,h*.19,p.moss,p.deep,0,8,3,.12);
            continue
         }
         if(kind===1||kind===5){
           if(v<.49)shards(x,y-.13,z,h*rnd(1,2.69),3);
           else if(v<.82)rock(x,y,z,h*.62,h*.46,h*.51,kind===5?p.stone:p.flower,p.ridge);
           else agave(x,y,z,h*.47,kind===5?0:4,7)
         }else if(kind===7&&v<.6)longReed(x,y,z,h*1.34,7);
         else if(kind===6&&v<.29)fanCoral(x,y,z,h*1.27,t);
         else if(kind===4&&v<.32)longReed(x,y,z,h,5);
         else if(kind===2&&v<.37){
           let a0=cos(t),b0=sin(t),l=1.71*h;
           tube([[x,y-.29,z,.17*h],[x+a0*h*.45,y+l*.35,z+b0*h*.45,.13*h],[x+a0*h*.59,y+l*.72,z+b0*h*.59,.091*h],[x+a0*.04,y+l,z+b0*.04,.011]],p.stone,p.slate,8,7,4,.16);
           collider(x,z,h*.21,y,y+l)
         }
         else if(v<.59)agave(x,y,z,h*(kind===3?1.5:1),pick([0,1,1,2,3]),9);
         else if(v<.78)mound(x,y-.08,z,h*.73,pick([0,1,2,3]),4);
         else if(v<.88)menhir(x,y,z,h*.36,h*1.81,rnd(-.12,.12));
         else rock(x,y,z,h*.72,h*.47,h*.49,p.slate,p.ridge)
      }
      flush(group,'Colony cover')
   }
   function understory(){
     for(let i=0;i<113;i++){
       reset(1482+i);
       let x=rnd(-8,8),z=rnd(-8,8),X=x+ox,Z=z+oz;
       if(hypot(X,Z)<17.6)continue;
       let f=geo.at(X,Z),y=f.y;p=palettes[f.kind];
       if(f.d<3.65||y<-.06)continue;
       let h=rnd(.09,.43)*(.5+.5*g),a=TAU*r();
       if(f.track<.94){
          if(i%3===0)orb(x,y-.008,z,h*.31,h*.12,h*.24,p.stone,p.slate,8,5,3,.15);
          continue
       }
       if(i<7&&f.track>1.25){
          if(i<2)antenna(x,y,z,rnd(.6,1.17),3);
          else if(f.kind===7||f.kind===4)plume(x,y,z,rnd(.61,1.93),2);
          else spores(x,y,z,rnd(.37,.86),4);
       }else{
          if(f.track<2.6&&i%4===1){
            cane(x,y-.064,z,x+.04,y+h,z,.019,.013,p.wood,p.under,0,4,.05);
            orb(x+.04,y+h,z,.069,.13,.065,p.light,p.petal,3,6,3,.097,.05)
          }
          for(let j=0;j<3;j++)blade(x,y-.03,z,a+j*2.31,h*rnd(.67,1.21),.69*h,.12*h,j?p.lawn:p.mint,p.under,0,.076,2,.12)
       }
     }
     // Resting shelves and forage use the same geometry as the scenery.
     // Register positions even in sparse regions on the edge of a desert.
     reset(462839);
     for(let j=0;j<2;j++){
        let x=rnd(-6.6,6.6),z=(j?1:-1)*rnd(2,6.8),X=ox+x,Z=oz+z;
        if(hypot(X,Z)<11){
           if(hypot(X,Z)<5.7||abs(X)<2.45)continue
        }
        let y=max(-.096,at(x,z)),w=rnd(.76,1.15);p=palettes[geo.at(X,Z).kind];
        rock(x,y-.07,z,w,rnd(.32,.55),w*.83,p.stone,p.slate);
        rock(x-w*.85,y-.12,z-.26,w*.37,.31,w*.49,p.wood,p.slate);
        const dx=x+w+.31,dz=z+.25;
        agave(dx,max(-.035,at(dx,dz)),dz,rnd(.43,.87),1,9);
        spores(x-.45,max(-.05,at(x-.45,z+w)),z+w,.43,3)
     }
     flush(group,'Low growth and seed lanterns')
   }
   function monument(){
     // Landmarks grow out of their own terrain. The outer habitat is generated
     // by the same rules whether it is reached from the east or the west.
     let size=rnd(.91,1.21);
     if(dune)duneTemple();
     else if(ash)ribs();
     else if(id===3)willow(0,.28,0,5.96*size);
     else if(id===4){weatherTree(-.2,.29,-.3,6.76*size,rnd(0,6));flush();flotilla()}
     else if(ice){shards(.29,.2,-.25,7.12*size,12,true);shards(1.84,.24,1.52,2.18,7,true)}
     else if(id===6)flotilla();
     else if(id===7)reedGrove();
     else {for(let j=0;j<4;j++)weatherTree(3*cos(j*1.57),.23,3*sin(j*1.57),rnd(4,8),r()*TAU)}
     flush(group,'Local biome')
     if(!dune&&!ice){
        let y=rnd(5.2,9),z=rnd(-14,-9);
        arch([[-14,-3,z,1.44],[-12,3,z-1,1.47],[-7,y*.78,z+.35,1.182],[.2,y,z-2,.96],[7,y*.92,z+.46,1.39],[13,1.94,z+2,1.63],[14,-3,z+4,1.85]],19);
        flush(group,'Aerial roots')
     }
   }



