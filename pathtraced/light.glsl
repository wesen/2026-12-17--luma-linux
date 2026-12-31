#version 460
#extension GL_EXT_ray_query : require
#extension GL_EXT_buffer_reference2 : require
#extension GL_EXT_scalar_block_layout : require
#extension GL_EXT_shader_explicit_arithmetic_types_int64 : require
// How light finds its way through the world, from the eye backwards. Both programs use this: trace.comp for pictures, live.comp for walking. shader.mjs puts the painting of worlds/lib/stage.js in place of the line with STAGE.
layout(local_size_x=8,local_size_y=8) in;
layout(binding=0) uniform accelerationStructureEXT all_;
struct Corner{vec3 p,n;vec2 at,pace;vec4 data;vec3 tint,shade,tip;};
struct Copy{vec4 a,b,c,data;vec3 tint,shade,tip;uint mesh;};
layout(buffer_reference,scalar) readonly buffer Corners{Corner v[];};
layout(buffer_reference,scalar) readonly buffer Triangles{uvec3 t[];};
struct Form{Corners corners;Triangles triangles;uint kind,ownData,ownInk,moves;float still,lean,mid;uint land;};
layout(buffer_reference,scalar) readonly buffer Forms{Form f[];};
layout(buffer_reference,scalar) buffer Copies{Copy c[];};
struct Choice{float y,high,far_,radius;uint form[3];float dice;};      // the same as in stream.hpp
layout(buffer_reference,scalar) buffer Trees{uvec2 t[];};
struct Old{vec4 a,b,c;};layout(buffer_reference,scalar) readonly buffer Olds{Old o[];};
layout(buffer_reference,scalar) buffer Choices{Trees trees;Olds olds;Choice c[];};
struct Entry{vec4 a,b,c;uvec4 rest;};
layout(buffer_reference,scalar) buffer Listed{Entry e[];};      // where the rays look for the copies
//NUMBERS
// The same for the pictures and the live view (struct Push in world.hpp).
layout(buffer_reference,scalar) buffer Words{uint w[];};
layout(push_constant,scalar) uniform P{Forms forms;Copies copies;Words pixels,ground;vec4 turn;vec3 from;float wide;uint frame;float mist,glow,moon,sky;uint drawing;float light,floor_;vec4 wasTurn;vec3 wasFrom;float exposure;vec2 jitter;uint style,level;vec2 shift;uint stride,spare;Words far__;float now,before,wind;uint many;Listed list;float disc,night,air,wet,waves,walks,shade,cups;Numbers numbers;Choices choices;}set_;
#define eye set_.from
#define time set_.now
float WATER;
//STAGE

const float PI=3.14159265;
uint seed;
float r1(){seed=seed*747796405u+2891336453u;uint w=((seed>>((seed>>28)+4u))^seed)*277803737u;return float((w>>22)^w)/4294967296.;}
vec2 r2(){return vec2(r1(),r1());}
uint mixed(uint a,uint b){a^=b*0x9E3779B9u;a=(a^(a>>16))*0x85ebca6bu;a=(a^(a>>13))*0xc2b2ae35u;return a^(a>>16);}
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
mat3 around(vec3 n){vec3 t=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n));return mat3(t,cross(n,t),n);}
vec3 scattered(vec3 n){vec2 u=r2();float a=2.*PI*u.x,c=sqrt(u.y);return around(n)*vec3(c*cos(a),c*sin(a),sqrt(1.-u.y));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rough3(vec3 q){return (fbm(q.xy+3.)+fbm(q.yz+17.)+fbm(q.zx+31.))/3.;}

// #region wind
// Where a copy stands at a moment. It leans as a whole, by the wind of the page (breeze() in stage.js), which crosses the land in long waves.
struct Stand{vec3 x,y,z,at;};
vec3 breezeAt(vec3 p,float s){float t=s*1.1+p.x*.23+p.z*.19,gust=.80+.35*sin(s*.31+p.x*.05)*sin(s*.13+p.z*.04+1.);return vec3(.62*sin(t)+.23*sin(2.3*t),-.08*abs(sin(t)),.45*cos(t*.83)+.2*sin(1.9*t))*set_.wind*gust;}
Stand standing(Copy c,Form f,float s){
  Stand w=Stand(vec3(c.a.x,c.b.x,c.c.x),vec3(c.a.y,c.b.y,c.c.y),vec3(c.a.z,c.b.z,c.c.z),vec3(c.a.w,c.b.w,c.c.w));if(f.moves==0u||set_.wind<=0.)return w;
  float own=fract(sin(dot(w.at.xz,vec2(12.9898,78.233)))*43758.5453);
  if(f.moves==2u){float t=s*(.10+.16*own)+own*50.;w.at+=vec3(sin(t)*1.3,sin(t*1.7+own*9.)*.45,cos(t*.8)*1.2);return w;}                 // spores, as the motes of the page
  vec3 b=breezeAt(w.at,s);
  if(f.moves==4u)b+=set_.wind*vec3(.16*sin(s*3.7+own*6.28),0.,.16*cos(s*3.1+own*17.));                                                  // a blade of grass trembles as well
  if(f.moves==3u){float t=s*1.5+own*6.28,beat=sin(t)+.35*sin(2.*t),wide=1.+.055*beat,tall=1.-.075*beat;vec3 to=vec3(.5*sin(s*.17+own*40.),.28*sin(s*.29+own*23.)-.05*cos(t),.5*cos(s*.13+own*31.));
    w.at+=to+w.y*f.mid*(1.-tall);w.x*=wide;w.z*=wide;w.y*=tall;}                                                                      // a medusa beats, and drifts around its place
  w.y+=b*f.lean;w.at+=b*f.still;return w;
}
// #endregion

struct Seen{float t;uint copy_,tri;vec2 b;bool front;};
// The nearest surface. A torn sheet has holes, and there one looks through it.
bool nearest(vec3 o,vec3 d,float from,float to,out Seen s){
  for(int k=0;k<6;k++){
    rayQueryEXT q;rayQueryInitializeEXT(q,all_,gl_RayFlagsOpaqueEXT,255,o,from,d,to);while(rayQueryProceedEXT(q));
    if(rayQueryGetIntersectionTypeEXT(q,true)==0)return false;
    s.t=rayQueryGetIntersectionTEXT(q,true);s.copy_=uint(rayQueryGetIntersectionInstanceCustomIndexEXT(q,true));s.tri=uint(rayQueryGetIntersectionPrimitiveIndexEXT(q,true));s.b=rayQueryGetIntersectionBarycentricsEXT(q,true);s.front=rayQueryGetIntersectionFrontFaceEXT(q,true);
    Copy c=set_.copies.c[s.copy_];Form f=set_.forms.f[c.mesh];uvec3 i=f.triangles.t[s.tri];vec3 w=vec3(1.-s.b.x-s.b.y,s.b);
    vec2 at=f.corners.v[i.x].at*w.x+f.corners.v[i.y].at*w.y+f.corners.v[i.z].at*w.z;vec4 data=f.ownData>0?f.corners.v[i.x].data:c.data;
    if(at.y>5.&&mod(floor(data.w+.0005),32.)!=6.){
      float torn=floor(at.y*.1+.05)*.1;vec2 g=vec2(at.x,at.y-torn*100.),h=g*vec2(4.,5.)+data.x*31.;
      if(fbm(h)*.75+.25*noise(h*5.)>1.-torn*(.20+.55*g.x)||g.x>1.-torn*(.30*noise(vec2(g.y*9.+data.x*50.,1.))+.10*noise(vec2(g.y*37.,5.)))){from=s.t+.001;continue;}
    }
    return true;
  }
  return false;
}

// Where that spot was at another moment.
vec3 spotAt(Seen s,float when){Copy c=set_.copies.c[s.copy_];if(set_.walks>0.&&when==set_.before&&set_.choices.c[s.copy_].high<0.){Old o=set_.choices.olds.o[s.copy_];c.a=o.a;c.b=o.b;c.c=o.c;}          // the page moves the animals, and nobody can work out where they were
  Form f=set_.forms.f[c.mesh];uvec3 i=f.triangles.t[s.tri];vec3 l=f.corners.v[i.x].p*(1.-s.b.x-s.b.y)+f.corners.v[i.y].p*s.b.x+f.corners.v[i.z].p*s.b.y;Stand w=standing(c,f,when);return w.x*l.x+w.y*l.y+w.z*l.z+w.at;}
struct Skin{vec3 p,n,flat_,color,dim,through,light,tint,shade;float rough,coat,metal,ior,look,glow;uint kind;};
Skin skin(Seen s,vec3 d,float pixel){
  Skin k;Copy c=set_.copies.c[s.copy_];Form f=set_.forms.f[c.mesh];uvec3 i=f.triangles.t[s.tri];vec3 w=vec3(1.-s.b.x-s.b.y,s.b);
  Corner A=f.corners.v[i.x],B=f.corners.v[i.y],C=f.corners.v[i.z];k.kind=f.kind;
  vec3 l=A.p*w.x+B.p*w.y+C.p*w.z,ln=A.n*w.x+B.n*w.y+C.n*w.z,move=vec3(c.a.w,c.b.w,c.c.w);Stand st=standing(c,f,set_.now);vec3 c0=st.x,c1=st.y,c2=st.z;
  mat3 m=mat3(c0,c1,c2),turned=mat3(cross(c1,c2),cross(c2,c0),cross(c0,c1));if(determinant(m)<0.)turned=-turned;
  k.p=m*l+st.at;vec3 e1=m*(B.p-A.p),e2=m*(C.p-A.p);k.flat_=normalize(cross(e1,e2));vec3 n=normalize(turned*ln+k.flat_*1e-6);
  if(dot(k.flat_,n)<0.)k.flat_=-k.flat_;bool back=dot(k.flat_,d)>0.;
  vP=vec3(dot(c.a,vec4(l,1.)),dot(c.b,vec4(l,1.)),dot(c.c,vec4(l,1.)));vN=n;          // the marks belong to where it stands without wind, or they would crawl over it
vAt=vRaw=A.at*w.x+B.at*w.y+C.at*w.z;vPace=A.pace*w.x+B.pace*w.y+C.pace*w.z;
  vData=f.ownData>0?A.data:c.data;if(f.ownData>0)vData.z=A.data.z*w.x+B.data.z*w.y+C.data.z*w.z;
  if(vData.z<0.){float lit_=0.;for(int i=0;i<24;i++)lit_=max(lit_,steps[i].z*(1.-smoothstep(.6,2.6,distance(steps[i].xy,vec2(c.a.w,c.c.w)))));vData.z=-vData.z*lit_;}          // a glow below 0 is asleep until somebody steps near it, as in the page
  if(f.ownInk>0){vTint=A.tint*w.x+B.tint*w.y+C.tint*w.z;vShade=A.shade*w.x+B.shade*w.y+C.shade*w.z;vTip=A.tip*w.x+B.tip*w.y+C.tip*w.z;}else{vTint=c.tint;vShade=c.shade;vTip=c.tip;}
  vLocal=l*vec3(length(c0),length(c1),length(c2))+(vData.x<.03?move:vec3(0.));footprint=pixel;
  float code=floor(vData.w+.0005),look=mod(code,32.),aged=clamp((vData.w-code)/.499,0.,1.),glow=max(0.,vData.z);
  if(look!=6.&&vRaw.y>5.)vAt.y=vRaw.y-floor(vRaw.y*.1+.05)*10.;
  vec3 tint,shade,up=n;float polish;if(back)n=-n;paint(look,aged,glow,n,tint,shade,polish);
  if(back)k.flat_=-k.flat_;k.tint=tint;k.shade=shade;k.look=look;k.glow=glow;

  // What it is made of. The marks of the printer stay in the colour, and the light decides how bright it is.
  k.color=clamp(mix(tint,shade,.12),0.,.92);k.through=vec3(0.);k.rough=.6;k.coat=1.;k.metal=0.;k.ior=1.45;float relief=0.,fine=0.,size=6.;
  if(look==3.){k.through=k.color*vec3(1.02,1.02,.92)*.75;k.color*=.75;k.rough=.32;relief=.0015;size=14.;}                    // a leaf: a coat of wax, and light goes through it
  else if(look==5.){k.through=k.color*.45;k.color*=.7;k.rough=.22;relief=.0012;size=9.;}                                    // a cap: moist
  else if(look==4.||look==0.){k.through=k.color*.25;k.color*=.8;k.rough=.35;relief=.001;size=9.;}
  else if(look==11.||look==9.){k.through=k.color*.7;k.color*=.4;k.rough=.15;}
  else if(look==6.){                                         // ground: damp, with wet hollows in which the lamps are mirrored
    float damp=smoothstep(.40,.62,fbm(vP.xz*.62+4.)*.8+.2*noise(vP.xz*3.7))*smoothstep(.80,.97,up.y)*set_.wet;k.rough=mix(.62,.10,damp);k.color*=mix(1.,.55,damp);relief=mix(.030,.004,damp);size=3.1;fine=mix(.006,.0004,damp);}
  else if(look==2.||look==12.){k.rough=.7;relief=.02;size=3.;fine=.004;}
  else if(look==1.||look==8.){k.rough=.45;relief=.015;size=2.5;fine=.003;}
  else if(look==10.||look==14.){k.metal=polish;k.rough=mix(.7,.28,polish);relief=.004;}
  else if(look==16.){k.through=k.color*.5;k.color*=.7;k.rough=.5;}
  // Small unevenness: the slope of a height that is made of noise.
  if(relief>0.&&pixel<.03){vec3 q=vLocal*size;float e=max(.02,pixel*size),h=rough3(q);vec3 g=vec3(rough3(q+vec3(e,0,0)),rough3(q+vec3(0,e,0)),rough3(q+vec3(0,0,e)))-h;g*=relief*size/e;
    if(fine>0.){vec3 z=vLocal*size*7.;float i_=max(.03,pixel*size*7.),a=rough3(z);g+=(vec3(rough3(z+vec3(i_,0,0)),rough3(z+vec3(0,i_,0)),rough3(z+vec3(0,0,i_)))-a)*fine*size*7./i_;}
    n=normalize(n-(g-dot(g,n)*n));}
  if(look==3.){                                              // the rib and the veins of a leaf stand out
    vec2 a=vAt;float m_=abs(a.y-.5)*2.,s_=a.y>.5?1.:-1.,v=fract(a.x*8.-m_*1.3)-.5,slope=clamp(-v*8.,-1.,1.)*exp(-v*v*60.),mid=exp(-m_*m_*300.)*clamp(m_*24.,0.,1.);
    vec2 u1=B.at-A.at,u2=C.at-A.at;float det=u1.x*u2.y-u1.y*u2.x;if(abs(det)>1e-9){vec3 ta=(e1*u2.y-e2*u1.y)/det,tb=(e2*u1.x-e1*u2.x)/det;
      n=normalize(n-(.16*slope*normalize(ta+1e-9)+(-.10*slope*s_+.5*mid*s_)*normalize(tb+1e-9)));}
  }
  if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.02));k.n=n;
  // By day the painter has a colour for the shade as well, often a cooler one. Light that comes from the sky and from other things takes that colour, as bright as the usual one would be. Only the sun shows the colour itself.
  k.dim=k.color;if(set_.night<1.){vec3 s=shade*max(1.+shadeHue,.05);s=mix(vec3(lum(s)),s,mix(.72,1.,clamp(set_.shade*2.-1.,0.,1.)));k.dim=mix(k.color,min(s*min(lum(k.color)*.95/max(lum(s),.015),5.),.92),set_.shade*(1.-set_.night));}
  // Its own light. In the page many leaves glow a little, because nothing else could light them. Here the lamps do that: caps, threads, lanterns, seeds. So a leaf keeps only a trace of its own.
  vec3 v=-d;float face=max(0.,dot(n,v));vec3 lamp=mix(tint*.95,vTip*1.08,smoothstep(.35,.95,face));
  lamp=mix(lamp,vec3(lum(lamp)),-.12);lamp=max(lamp,0.)*mix(vec3(1.),vec3(1.05,.86,1.12),smoothstep(0.,.25,lamp.b-.3*lamp.r));
  lamp*=mix(1.,.62,smoothstep(.30,.92,fract(vAt.y*8.+.5))*step(.001,glow)*step(.05,vAt.x));    // the ribs of the page
                     // mint light would paint the whole forest green
  float own=(look==3.?.05:look==5.?1.:1.6)*mix(.10,1.,smoothstep(.40,.54,glow));
  // A cap shines most from below, where the gills are, and through its thin rim. Its crown is thicker and darker, so one sees its form.
  float form=look==5.?(up.y<-.1?1.5:mix(1.,.20,smoothstep(.15,.97,up.y))+.35*pow(1.-face,2.)):mix(1.15,.7,face);
  k.light=lamp*glow*own*form*set_.glow;
  if(look==4.&&set_.cups>0.)k.light+=tint*vec3(.80,.95,1.08)*smoothstep(.55,.80,lum(tint))*(.25+.75*smoothstep(.1,.9,vRaw.x))*set_.cups;          // a pale cup with a lamp in it shines through, like a lampshade
  return k;
}

// Mist lies on the ground and grows thin above it. How much of it there is between o and o + d * t:
const float LOW=2.2;
float ground_(){return set_.floor_;}
float thick(vec3 o,vec3 d,float t){float base=exp(-clamp((o.y-ground_())/LOW,-2.,20.)),k=d.y/LOW;return set_.mist*(.07*t+1.3*base*(abs(k*t)<1e-3?t:(1.-exp(-clamp(k*t,-30.,30.)))/k));}
float lobe(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}

// The words of a chapter (chapters.txt) decide between the moon of the Night Bloom and the sun of the page. By day, sunHue says how warm the light is.
vec3 moonColor(){return mix(max(1.+sunHue,0.)*1.6,mix(c_sun,vec3(.40,.50,1.),.72)*2.6,set_.night)*sunPower;}
const float DISC=.0752;                                      // as large as the sun is painted. How large it is for the shadows, set_.disc says
// A sun that stands lower than nine degrees lights the land from nine: otherwise every hill on the horizon would hide half of it.
vec3 toMoon(){vec2 u=r2();float c=1.-u.y*(1.-cos(set_.disc)),s=sqrt(1.-c*c);return around(set_.night<1.?normalize(vec3(sunDir.x,max(sunDir.y,.15),sunDir.z)):normalize(sunDir))*vec3(s*cos(2.*PI*u.x),s*sin(2.*PI*u.x),c);}
// The moonlight that arrives here, after what stands in between and the mist.
// Below the crowns of a forest, the flecks of the page (canopySun) say where the sun comes through, as real crowns would let hardly any of it pass. There, only what lies less than fourteen meters above a point throws a shadow on it: trunks do, and crowns do not.
// The mist asks the same question, so a shaft of light stands exactly above its fleck.
vec3 moonAt(vec3 q,vec3 l){
  Seen s;if(sunDir.y<.02)return vec3(0.);float part=cloudShade(q),reach=300.;
  if(canopy>0.&&r1()<smoothstep(0.,.5,canopy)){part*=canopySun(vec3(q.xz-l.xz/max(l.y,.05)*(q.y-ground_()),q.y).xzy);reach=14./max(l.y,.05);}
  if(part<.002||nearest(q,l,.003,reach,s))return vec3(0.);return moonColor()*set_.moon*part*exp(-thick(q,l,60.));}
// The darkroom squeezes bright light. So that the painted sky ends up on the display in the colours of the page, it is stretched by as much before.
vec3 shown(vec3 c){float g=lum(c);c=max(g+(c-g)/1.1,1e-4);float p=max(c.r,max(c.g,c.b));return c*(-log(1.-min(p,.97))/1.05/p/set_.exposure);}
// The haze of the page (usualAir and usualHaze in stage.js) after so many meters. It follows the whole way of the light, so it also lies over what one sees in a mirror.
float airTo(float way,float y){return mist*set_.air*pow(max(0.,way-7.)*.026,1.5)*(.55+.45*exp(-max(0.,y)*.10));}
vec3 hazeOf(vec3 d,float a){return mix(mix(c_cliff,c_haze,.45),skyColor(vec3(d.x,max(d.y,0.)*.5,d.z)),smoothstep(.15,.85,a));}
// By day the sun stands low in some chapters, and the page lights flat ground all the same. So a surface is bright as soon as the sun reaches it.
float lit(float c){return c<=0.?0.:mix(.9*smoothstep(0.,.35,c),c,set_.night);}
// disc: with the sun in it. mirrored: in a mirror the sun is as bright as it is, and not as it is painted.
vec3 heaven(vec3 d,bool disc,bool mirrored){ray=d;paintSky();vec3 c=outColor.rgb;if(!disc){float r=acos(clamp(dot(d,normalize(sunDir)),-1.,1.));if(r<DISC*1.3)c=skyColor(d);return mix(vec3(lum(c)),c,mix(.45,1.,set_.night))*set_.sky;}      // by day, the colour of the shade (dim) already has the hue of the sky in it
  vec3 day=set_.night<1.?shown(c):vec3(0.);if(!mirrored&&set_.night<1.){float r=acos(clamp(dot(d,normalize(sunDir)),-1.,1.)),up=smoothstep(.3,.9,sunPower);day+=up*c_sun*(9.*(1.-smoothstep(DISC*.90,DISC,r))+.35*exp(-max(0.,r-DISC)*14.));}          // the sun itself: bright enough for a glare around it. A moon stays as it is painted
  if(mirrored&&set_.night<1.)day+=moonColor()*set_.moon*6.*(1.-smoothstep(DISC*.8,DISC,acos(clamp(dot(d,normalize(sunDir)),-1.,1.))));if(set_.night<=0.)return day;
  float stars=max(0.,lum(c)-lum(skyColor(d))*1.6);return mix(day,c*mix(.10,.42,smoothstep(.55,-.02,d.y))*set_.sky*step(-.03,d.y)+c*stars*5.,set_.night);}
vec3 starlight(vec3 d){ray=d;paintSky();vec3 c=outColor.rgb;return c*max(0.,lum(c)-lum(skyColor(d))*1.6)*5.*set_.night;}

// How much of a thing at this distance is covered by haze and mist. The pen draws less there, and leaves the colours as they are.
float veiled(vec3 d,float t){return set_.night>=1.?0.:(1.-exp(-airTo(t,eye.y+d.y*t)-(set_.mist>0.?thick(eye,d,t):0.)))*(1.-set_.night);}

// The surface of a pool moves a little.
vec3 ripples(vec2 w){float e=.03,ti=time*.35,amount=.012*set_.waves;
  #define SWELL(v) (noise((v)*vec2(1.1,2.6)+ti)+.45*noise((v)*vec2(3.1,5.7)-ti*1.7)+.2*noise((v)*11.+ti*2.))
  float h=SWELL(w);return normalize(vec3(-(SWELL(w+vec2(e,0))-h)/e*amount,1.,-(SWELL(w+vec2(0,e))-h)/e*amount));}
// What the eye sees first. Who has already asked for it hands it on, and it is not asked for again.
struct First{bool any_,wet;float t;Seen s;Skin m;};
bool pool(vec3 o,vec3 d,float t,out float w){w=1e9;if(WATER<-900.||abs(d.y)<1e-5)return false;w=(WATER-o.y)/d.y;return w>.002&&w<t&&w<200.;}
// One path: it goes on until it meets the sky, is swallowed, or has turned `most` times.
vec3 follow(vec3 o,vec3 d,int most,bool known,First first){
  vec3 T=vec3(1.),L=vec3(0.);float way=0.;bool sharp=true;
  for(int k=0;k<most;k++){
    Seen s;bool any_;if(k==0&&known){any_=first.any_;s=first.s;}else any_=nearest(o,d,.002,400.,s);float t=any_?s.t:400.;
    bool wet=false;if(WATER>-900.&&abs(d.y)>1e-5){float w=(WATER-o.y)/d.y;if(w>.002&&w<t&&w<200.){t=w;wet=true;}}
    // The mist catches light on its way.
    float want=-log(1.-r1());if(set_.mist>0.&&o.y>WATER-.001&&thick(o,d,t)>want){
      float a=0.,b=t;for(int i=0;i<14;i++){float m=.5*(a+b);if(thick(o,d,m)<want)a=m;else b=m;}
      o+=d*a;way+=a;T*=vec3(.93,.95,.98);vec3 l=toMoon();L+=T*moonAt(o,l)*lobe(dot(d,l),.45);
      float g_=.45,x=r1(),q=(1.-g_*g_)/(1.-g_+2.*g_*x),c=(1.+g_*g_-q*q)/(2.*g_),h=2.*PI*r1(),n_=sqrt(max(0.,1.-c*c));d=normalize(around(d)*vec3(n_*cos(h),n_*sin(h),c));sharp=false;
      if(k>3){float live=min(.95,max(T.x,max(T.y,T.z)));if(r1()>live)break;T/=live;}
      continue;
    }
    way+=t;
    if(sharp&&set_.air>0.&&(any_||wet)){float y=o.y+d.y*t,a=1.-exp(airTo(way-t,y)-airTo(way,y));vec3 h=hazeOf(d,a),s=shown(h);a/=a+(1.-a)*max(1.,s.g/max(h.g,1e-3));L+=T*a*s;T*=1.-a;}      // mixed as the page mixes it, on the display
    if(wet){                                                 // the surface of a pool: a mirror that moves a little, and a dark body
      o+=d*t;bool above=d.y<0.;vec2 w=o.xz;vec3 n=ripples(w);if(!above)n=-n;
      float c=max(1e-3,-dot(d,n)),eta=above?1./1.33:1.33,k2=1.-eta*eta*(1.-c*c),F=k2<0.?1.:.02+.98*pow(1.-(above?c:sqrt(k2)),5.);
      if(r1()<F){d=reflect(d,n);if(above&&d.y<.002)d.y=.002;d=normalize(d);}else d=normalize(refract(d,n,eta));
      if(!above)T*=exp(-t*vec3(1.1,.55,.38));                // water takes the red first
      o+=d*.002;sharp=true;continue;
    }
    if(!any_){L+=min(T*heaven(d,sharp,k>0),vec3(k==0?100.:sharp?mix(40.,6.,set_.night):6.));break;}
    if(WATER>-900.&&o.y<WATER)T*=exp(-t*vec3(1.1,.55,.38));
    Skin m;if(k==0&&known)m=first.m;else m=skin(s,d,max(way*perPixel,sharp?0.:.02*t));
    // A pink lamp on a pink petal would give red, and all of the painter's colours would drift. So a lamp sheds a paler light than the one it shows.
    vec3 shed=m.light;if(sharp)shed*=.62;else{float a=lum(shed);shed=mix(shed,vec3(a)*vec3(1.,.93,1.16),.68);}L+=min(T*shed,vec3(k==0?100.:24.));
    if(m.kind==2){o=m.p+d*.001;continue;}
    if(m.kind==1){                                           // thin glass, with colours that turn with the angle, as on a soap bubble
      float c=abs(dot(m.n,d)),F=.05+.95*pow(1.-c,4.);vec3 film=.5+.5*cos(6.2832*(1.4*c+vec3(0.,.33,.67)));
      if(r1()<F){d=reflect(d,m.n);T*=mix(vec3(1.),film*1.4,.6);o=m.p+m.flat_*.002;}else{T*=mix(vec3(1.),sqrt(max(vTint,.02)),.25);o=m.p+d*.002;}
      continue;
    }
    vec3 q=m.p+m.flat_*.0015,l=toMoon();float c=max(1e-3,-dot(m.n,d));
    float F=.04+.96*pow(1.-c,5.)*(1.-.85*m.rough);vec3 mirror_=mix(vec3(F),mix(m.color,vec3(1.),F),m.metal);
    float shine=clamp(max(F*m.coat,m.metal),.02,.98);
    if(r1()<shine){                                          // the glossy part
      T*=mirror_/shine;float a=max(.02,m.rough*m.rough);vec3 vv=-(transpose(around(m.n))*d),vh=normalize(vec3(a*vv.xy,vv.z));
      vec3 t1=dot(vh.xy,vh.xy)>1e-9?vec3(-vh.y,vh.x,0.)/length(vh.xy):vec3(1,0,0),t2=cross(vh,t1);vec2 w=r2();float r=sqrt(w.x),f=2.*PI*w.y,p1=r*cos(f),p2=r*sin(f),s_=.5*(1.+vh.z);p2=mix(sqrt(1.-p1*p1),p2,s_);
      vec3 nh=p1*t1+p2*t2+sqrt(max(0.,1.-p1*p1-p2*p2))*vh,hh=around(m.n)*normalize(vec3(a*nh.xy,max(1e-4,nh.z)));vec3 to=reflect(d,hh);
      if(dot(l,m.n)>0.&&m.rough>.2){vec3 h=normalize(l-d);float a2=a*a,nh_=max(0.,dot(m.n,h)),D=a2/(PI*pow(nh_*nh_*(a2-1.)+1.,2.));L+=min(T*moonAt(q,l)*min(D,30.)*.25/max(.2,max(c,dot(m.n,l)))*dot(m.n,l),vec3(4.));}
      if(dot(to,m.flat_)<=0.)break;d=to;o=q;sharp=m.rough<=.2;
    }else{
      T/=1.-shine;T*=1.-m.metal;float a=lum(m.color),b=lum(m.through),part=b/max(1e-5,a+b);
      vec3 under=m.p-m.flat_*.0015;
      if(r1()<part){T*=m.through/max(part,1e-4);if(dot(l,m.n)<0.)L+=T*moonAt(under,l)*lit(-dot(l,m.n))/PI;d=scattered(-m.n);if(dot(d,m.flat_)>0.)d=reflect(d,m.flat_);o=under;}
      else{T/=max(1.-part,1e-4);if(dot(l,m.n)>0.&&dot(l,m.flat_)>0.)L+=T*m.color*moonAt(q,l)*lit(dot(l,m.n))/PI;T*=m.dim;d=scattered(m.n);if(dot(d,m.flat_)<0.)d=reflect(d,m.flat_);o=q;}
      sharp=false;
    }
    if(k>2){float live=min(.95,max(T.x,max(T.y,T.z)));if(r1()>live)break;T/=live;}
  }
  if(any(isnan(L))||any(isinf(L)))L=vec3(0.);
  return L;
}
