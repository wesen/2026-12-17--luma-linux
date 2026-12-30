// The paths: everything that happens to one path of light, written once, in the language of the graphics card.
// lightbox.js runs it on the card of the reader. test/trace/host.cpp is the same text, compiled for a processor, for finished prints and films.
// So it keeps to words that both understand. Whoever runs it brings four functions:
//   nearest(o, d, reach, sure)  the first triangle on the way from o in the direction d, for the line //NEAREST. Any triangle nearer than sure that stops the light is enough
//   triAt(i), cornerAt(i)       the lists of trace.js: three rows for each triangle, and three for each corner
//   copyAt(i), lampAt(i)        eleven rows for each copy, and two for each lamp
import { WORDS } from './stage.js'

const between = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`paths.js misses "${a < 0 ? from : to}" in stage.js`); return text.slice(a, b) }

// The marks of a surface are those of the drawn picture. This cuts them out of its program and makes a function of them.
// Painted foliage takes forty lines of its own, so they are only there if a scene has some.
const marks = foliage => `${foliage ? `
${between(WORDS.SURFACE, 'vec3 leafOf(', '// #endregion').replace('out vec3 turn_', 'OUT(vec3) turn_')}` : ''}
struct Marks{vec3 tint,shade,n;float look,tone,glow,river,polish,grain;vec2 at;bool hole;};
Marks marksOf(vec3 vP,vec3 vN,vec3 vTint,vec3 vShade,vec3 vTip,vec3 vLocal,vec2 vRaw,vec4 vData,vec3 eye,float foot){
  Marks M;M.hole=false;vec2 vAt;
  ${(foliage ? t => t : t => t.replace(/\n  else if\(look==16\.\)\{[\s\S]*?\n  \}(?=\n)/, ''))(between(WORDS.SURFACE, 'float code=floor(vData.w', '  // #region light'))
    .replace(/usual\[[^\]]*\]/, '0.').replace(/\)discard;/g, '){M.hole=true;return M;}').replace('!gl_FrontFacing', 'false').replace('fwidth(vP.y*3.)', '(3.*foot)').replace('-(viewMatrix*vec4(vP,1.)).z*perPixel', 'foot')}
  M.tint=clamp(tint,0.,1.);M.shade=shade;M.n=n;M.look=look;M.tone=tone;M.glow=glow;M.river=river;M.polish=polish;M.grain=grain;M.at=vAt;return M;
}`
// The sky of the drawn picture, with its sun, clouds, planet and far hills.
const heaven = own => `
${between(WORDS.SKY, 'float ridge(', 'void main()')}
${own ? own.text : ''}
vec3 heavenOf(vec3 ray,OUT(float) shine){
  ${between(WORDS.SKY, 'vec3 d=normalize(ray)', '//OWN').replace('length(gl_FragCoord.xy*0.)', '0.')}
  ${own ? 'c=skyOf(d,c);' : ''}
  shine=glow;return c;
}`
// The strokes of the printer, along and around a form.
const strokes = between(WORDS.SURFACE, 'float ruled(', '// #endregion').replace(/gl_FragCoord\.xy/g, 'here') + between(WORDS.SURFACE, 'float paceOf(', '// #region crown')

// Everything that is the same for all paths. The names with c_ are the colors of the palette.
export const GIVEN = ['vec2 here', 'uint path', 'uint address']
export const follower = ({ sky = null, foliage = false } = {}) => `
${marks(foliage)}
${heaven(sky)}
${strokes}
const float PI=3.14159265,FAR=1e4;

// #region dice
// Dice with an address. path is the number of this path, address belongs to the pixel, and use says what the two numbers are for.
// Seen over many paths, the pairs of one address fill the square evenly.
uint mixed(uint v){v=v*747796405u+2891336453u;v=((v>>((v>>28u)+4u))^v)*277803737u;return (v>>22u)^v;}
uint mirrored(uint v){                                         // the 32 bits of a number, back to front
  v=(v<<16u)|(v>>16u);v=((v&0x00ff00ffu)<<8u)|((v&0xff00ff00u)>>8u);v=((v&0x0f0f0f0fu)<<4u)|((v&0xf0f0f0f0u)>>4u);
  v=((v&0x33333333u)<<2u)|((v&0xccccccccu)>>2u);return ((v&0x55555555u)<<1u)|((v&0xaaaaaaaau)>>1u);
}
uint shaken(uint v,uint s){v+=s;v^=v*0x6c50b47cu;v^=v*0xb82f1e52u;v^=v*0xc7afe638u;v^=v*0x8d22f6e6u;return v;}      // every bit depends on those below it
uint woven(uint v){v^=v>>16u;v^=(v>>8u)&0x00ff00ffu;v^=(v>>4u)&0x0f0f0f0fu;v^=(v>>2u)&0x33333333u;v^=(v>>1u)&0x55555555u;return v;}
vec2 dice(uint use){
  uint s=mixed(address+use*0x9e3779b9u),i=mirrored(shaken(mirrored(path),s));
  return vec2(float(mirrored(shaken(i,mixed(s+1u)))>>8u),float(mirrored(shaken(woven(i),mixed(s+2u)))>>8u))/16777216.;
}
// #endregion

// ---------------------------------------------------------------- directions

vec3 anywhere(vec2 u){float z=1.-2.*u.x,r=sqrt(max(0.,1.-z*z)),a=2.*PI*u.y;return vec3(r*cos(a),r*sin(a),z);}      // every direction is as likely as any other
void sidesOf(vec3 n,OUT(vec3) a,OUT(vec3) b){float s=n.z<0.?-1.:1.,k=-1./(s+n.z),m=n.x*n.y*k;a=vec3(1.+s*n.x*n.x*k,s*m,-s*n.x);b=vec3(m,s+n.y*n.y*k,-n.y);}
// A direction less than so far from the middle of a cone. wide is 1 minus the cosine of its half angle.
vec3 inCone(vec3 m,float wide,vec2 u){float k=u.x*wide,r=sqrt(max(0.,k*(2.-k))),a=2.*PI*u.y;vec3 x,y;sidesOf(m,x,y);return normalize(x*(r*cos(a))+y*(r*sin(a))+m*(1.-k));}
vec3 likely(vec3 n,vec2 u){vec3 d=n+anywhere(u)*.9999;return normalize(d);}                                          // the more likely, the more it faces the light that comes from there
float gray(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 kept(vec3 c,float most){return c*min(1.,most/max(max(c.x,max(c.y,c.z)),1e-6));}       // a color that is brighter than this gets darker, and stays the same color

// ---------------------------------------------------------------- what a ray has met

struct Hit{float t,u,v;int tri,copy;bool sheer;};               // sheer: light may come through this copy, because it has holes or is a pane
//NEAREST
struct Spot{vec3 at,off,n,face,color,shade,tip,glow;float who,matter,rough,tone,look,along,across,far;vec2 pace,gu,gw;int copy;bool hole,front;};
vec3 dye(float v){vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.;return c*c;}
uniform float rivers;uniform vec3 across_,up_;                                      // the way to the next pixel on the right, and to the next one above, for a distance of one meter

// Matter: 0 matte, 1 thin leaf, 2 metal, 3 pane of glass, 4 solid glass, 5 wax, 6 lacquer
Spot spotOf(Hit h,vec3 o,vec3 d,float gone){
  Spot s;int r=h.copy*11,k=h.tri*3;
  vec4 A=triAt(k),B=triAt(k+1),C=triAt(k+2),ia=copyAt(r),ib=copyAt(r+1),ic=copyAt(r+2),ma=copyAt(r+3),mb=copyAt(r+4),mc=copyAt(r+5),c0=copyAt(r+6),c1=copyAt(r+7),c2=copyAt(r+8),c3=copyAt(r+9),c4=copyAt(r+10);
  //@ matter c3.y; marks c3.x; glow c2.w; shines c4.x; grain c1.w
  int i=int(A.w)*3,j=int(B.w)*3,q=int(C.w)*3;float w=1.-h.u-h.v;
  vec4 ni=cornerAt(i),nj=cornerAt(j),nq=cornerAt(q),bi=cornerAt(i+1),bj=cornerAt(j+1),bq=cornerAt(q+1),ti=cornerAt(i+2),tj=cornerAt(j+2),tq=cornerAt(q+2);
  //@ dyed ti.z tj.z tq.z
  vec3 p=A.xyz+B.xyz*h.u+C.xyz*h.v,own=ni.xyz*w+nj.xyz*h.u+nq.xyz*h.v,flat_=cross(B.xyz,C.xyz);
  s.at=vec3(dot(ma.xyz,p)+ma.w,dot(mb.xyz,p)+mb.w,dot(mc.xyz,p)+mc.w);s.copy=h.copy;s.far=gone;
  s.n=normalize(ia.xyz*own.x+ib.xyz*own.y+ic.xyz*own.z);s.face=normalize(ia.xyz*flat_.x+ib.xyz*flat_.y+ic.xyz*flat_.z);
  if(dot(s.face,s.n)<0.)s.face=-s.face;
  s.front=dot(s.face,d)<0.;if(!s.front){s.face=-s.face;s.n=-s.n;}
  vec3 e1=vec3(dot(ma.xyz,B.xyz),dot(mb.xyz,B.xyz),dot(mc.xyz,B.xyz)),e2=vec3(dot(ma.xyz,C.xyz),dot(mb.xyz,C.xyz),dot(mc.xyz,C.xyz));
  // A smooth form made of flat triangles would throw a jagged shadow on itself. So the next ray begins on the smooth form (Hanika 2021).
  vec3 na=ia.xyz*ni.x+ib.xyz*ni.y+ic.xyz*ni.z,nb=ia.xyz*nj.x+ib.xyz*nj.y+ic.xyz*nj.z,nc=ia.xyz*nq.x+ib.xyz*nq.y+ic.xyz*nq.z;float side=s.front?1.:-1.;
  na=normalize(na)*side;nb=normalize(nb)*side;nc=normalize(nc)*side;
  vec3 pa=e1*h.u+e2*h.v,pb=pa-e1,pc=pa-e2;s.off=s.at-na*(w*min(0.,dot(pa,na)))-nb*(h.u*min(0.,dot(pb,nb)))-nc*(h.v*min(0.,dot(pc,nc)));
  // along and across, for marks and strokes. Where a tube closes, across jumps from its last corner back to 0.
  float x0=bi.x,x1=bj.x,x2=bq.x;if(abs(mod(floor(c3.x+.0005),32.)-6.)>.5&&max(x0,max(x1,x2))<5.&&max(x0,max(x1,x2))-min(x0,min(x1,x2))>.6){x0+=x0<.5?1.:0.;x1+=x1<.5?1.:0.;x2+=x2<.5?1.:0.;}
  s.along=ni.w*w+nj.w*h.u+nq.w*h.v;s.across=x0*w+x1*h.u+x2*h.v;
  //@ across s.across
  s.pace=bi.yz*w+bj.yz*h.u+bq.yz*h.v;
  {vec3 a=across_*gone,b=up_*gone;float g=dot(d,s.face);a-=d*(dot(a,s.face)/g);b-=d*(dot(b,s.face)/g);      // how far the next pixel lies from here on this surface, and how much along and across have changed there
   float aa=dot(e1,e1),bb=dot(e2,e2),ab=dot(e1,e2),z=1./max(aa*bb-ab*ab,1e-20);vec2 da=vec2(dot(a,e1)*bb-dot(a,e2)*ab,dot(a,e2)*aa-dot(a,e1)*ab)*z,db=vec2(dot(b,e1)*bb-dot(b,e2)*ab,dot(b,e2)*aa-dot(b,e1)*ab)*z;
   vec2 du=vec2(nj.w-ni.w,nq.w-ni.w),dw=vec2(x1-x0,x2-x0);s.gu=vec2(dot(du,da),dot(du,db));s.gw=vec2(dot(dw,da),dot(dw,db));}
  // The color, as in the drawn picture.
  vec3 t=c0.xyz,dark=c1.xyz,tip=c2.xyz;
  if(ti.z+tj.z+tq.z>0.){float much=ti.z*w+tj.z*h.u+tq.z*h.v;vec3 m=dye(ti.x)*w+dye(tj.x)*h.u+dye(tq.x)*h.v,mm=dye(ti.y)*w+dye(tj.y)*h.u+dye(tq.y)*h.v;t=mix(t,m,much);dark=mix(dark,mm,much);tip=mix(tip,m,much);}
  float wide=sqrt((dot(ma.xyz,ma.xyz)+dot(mb.xyz,mb.xyz)+dot(mc.xyz,mc.xyz))/3.);          // how many meters of the world one meter of the shape is
  vec3 s2=vec3(length(vec3(ma.x,mb.x,mc.x)),length(vec3(ma.y,mb.y,mc.y)),length(vec3(ma.z,mb.z,mc.z)));
  Marks m=marksOf(s.at,s.n,t,dark,tip,p*s2+(c0.w<.03?vec3(ma.w,mb.w,mc.w):vec3(0.)),vec2(s.along,s.across>1.&&s.across<5.?s.across-1.:s.across),vec4(c0.w,c1.w,c2.w,c3.x),o,length(across_)*gone);
  s.pace/=wide;s.matter=c3.y;s.hole=m.hole;if(m.hole)return s;
  s.n=m.n;s.color=m.tint;s.shade=m.shade;s.tip=tip;s.who=c0.w;s.look=m.look;s.tone=m.tone+16.*floor(c3.x/512.);s.across=m.at.y;s.rough=.32;
  if(dot(s.n,s.face)<.02)s.n=normalize(s.n+s.face*(.03-dot(s.n,s.face)));
  if(s.matter==2.){float f=dice(uint(gone*64.)+77u).x;s.rough=mix(.22,.5,m.grain);if(m.look==10.||m.look==14.){if(f>m.polish)s.matter=0.;}else s.rough=.18;}      // rust and moss are matte
  if(rivers>.5&&m.river>.5){s.color=mix(c_water,c_deep,.35)*.7;s.matter=6.;s.n=normalize(vec3(0.,1.,0.)+.10*vec3(noise(s.at.xz*3.)-.5,0.,noise(s.at.zx*3.+9.)-.5));}      // running water: lacquer on a dark ground
  if(m.look==7.||m.look==9.){                                  // opal and film: the color depends on the direction
    float z=fract(dot(s.n,-d)*1.9+.9*fbm(p.xy*.9)+c0.w*1.3)*4.;vec3 u=z<1.?mix(c_mint,c_petal,z):z<2.?mix(c_petal,c_sun,z-1.):z<3.?mix(c_sun,c_sky,z-2.):mix(c_sky,c_mint,z-3.);
    s.color=mix(s.color,u,.30+.55*pow(1.-max(0.,dot(s.n,-d)),1.6));
  }
  s.glow=vec3(0.);
  if(m.glow>.001){vec3 lamp=mix(m.tint*.95,tip*1.08,smoothstep(.35,.95,max(0.,dot(s.n,-d))));s.glow=lamp*m.glow*c4.x;}
  return s;
}

// ---------------------------------------------------------------- mist and water

uniform vec4 airing,airTint,wetting;                           // how thick the air is at the ground (a share for each meter), how much of it lies high up, the height in which the rest thins out, and how much light goes on ahead. Then the color of its drops, and the height where the mist ends. For water: color, and how thick it is
// #region air
// How much air lies on the way from o, t meters far? The mist is thickest at the ground, so a way that goes down collects more of it. Above the height airTint.w the air is clear.
float airEnd(vec3 o,vec3 d,float t){return d.y>1e-4?min(t,max(0.,(airTint.w-o.y)/d.y)):t;}
float airUpTo(vec3 o,vec3 d,float t){
  t=airEnd(o,d,t);
  float k=d.y/airing.z,low=exp(-max(o.y,-2.)/airing.z),way=abs(k*t)<1e-3?t:(1.-exp(clamp(-k*t,-30.,8.)))/k;
  return airing.x*(airing.y*t+(1.-airing.y)*low*way);
}
float airAt(float y){return airing.x*(airing.y+(1.-airing.y)*exp(-max(y,-2.)/airing.z));}
// Which share of the light that a drop sends out goes in this direction? c is 1 straight ahead. The mean of all directions is 1.
float ahead(float c){float g=airing.w,k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
// #endregion
vec3 aheadOf(vec3 d,vec2 u){float g=airing.w,q=(1.-g*g)/(1.-g+2.*g*u.x),c=abs(g)<1e-3?1.-2.*u.x:clamp((1.+g*g-q*q)/(2.*g),-1.,1.),r=sqrt(max(0.,1.-c*c)),a=2.*PI*u.y;vec3 x,y;sidesOf(d,x,y);return normalize(x*(r*cos(a))+y*(r*sin(a))+d*c);}
vec3 waveAt(vec2 w){float t=time*.35,e=.04;vec2 q=w*vec2(1.1,2.6)+vec2(t*.3,t);float a=noise(q),b=noise(q+vec2(e,0.)),c=noise(q+vec2(0.,e));vec2 z=w*vec2(2.7,7.)-vec2(t*.6,t*1.3);float p=noise(z),q1=noise(z+vec2(e,0.)),r=noise(z+vec2(0.,e));return normalize(vec3(-(b-a)/e*.022-(q1-p)/e*.012,1.,-(c-a)/e*.040-(r-p)/e*.024));}

// ---------------------------------------------------------------- mirrors, metal, glass

float bends(float c,float eta){float s=eta*eta*(1.-c*c);if(s>=1.)return 1.;float t=sqrt(1.-s),a=(eta*c-t)/(eta*c+t),b=(c-eta*t)/(c+eta*t);return .5*(a*a+b*b);}      // the share of the light that glass or water throws back. c: how straight the ray meets it, eta: 1 over 1.5 from outside
// #region metal
// Metal is a crowd of tiny mirrors. rough says how far they lean. Choose one that can be seen from here, and mirror the ray in it (Dupuy and Benyoub 2023).
vec3 tinyMirror(vec3 v,vec3 n,float rough,vec2 u){
  vec3 x,y;sidesOf(n,x,y);vec3 w=normalize(vec3(dot(v,x)*rough,dot(v,y)*rough,dot(v,n)));
  float a=2.*PI*u.x,z=(1.-u.y)*(1.+w.z)-w.z,r=sqrt(clamp(1.-z*z,0.,1.));vec3 c=vec3(r*cos(a),r*sin(a),z)+w;
  c=normalize(vec3(c.x*rough,c.y*rough,c.z));return x*c.x+y*c.y+n*c.z;
}
float lean(float c,float rough){float k=rough*rough;return 2.*c/(c+sqrt(k+(1.-k)*c*c));}                          // the share of the tiny mirrors that no other one hides
vec3 toWhite(vec3 color,float c){float k=clamp(1.-c,0.,1.);return color+(1.-color)*(k*k*k*k*k);}                  // along the surface, everything is a mirror (Schlick 1994)
// #endregion
vec3 shineOf(vec3 color,float rough,vec3 n,vec3 v,vec3 l){
  float a=dot(n,v),b=dot(n,l);if(a<=0.||b<=0.)return vec3(0.);vec3 h=normalize(v+l);float c=dot(n,h),k=rough*rough,q=c*c*(k-1.)+1.;
  return toWhite(color,dot(v,h))*(k/(q*q)*lean(a,rough)*lean(b,rough)/(4.*a));                                   // times pi, as everywhere here
}
// What does this place send on in the direction v, of the light that comes from l?
vec3 giveOf(Spot s,vec3 v,vec3 l){
  float c=dot(s.n,l);
  if(s.matter==1.)return c>0.?s.color*(.5*c):s.color*vec3(1.,1.,.62)*(-.5*c);                               // a leaf throws half of the light back, and lets the other half through
  if(s.matter==2.)return shineOf(s.color,s.rough,s.n,v,l);
  return s.color*max(c,0.);
}

// Water and glass throw a part of the light back, and let the rest through. Chance decides, so often as it is right.
void atWater(INOUT(vec3) o,INOUT(vec3) d,float t,INOUT(float) wet,INOUT(bool) mirror,uint use){
  vec3 p=o+d*t,n=waveAt(p.xz);if(d.y>0.)n=-n;float c=max(-dot(n,d),.02),f=bends(c,wet>.5?1.333:.7502);
  if(dice(use+2u).x<f){d=reflect(d,n);if(d.y*(wet>.5?-1.:1.)<.01)d.y=wet>.5?-.01:.01;d=normalize(d);o=p+n*2e-3;mirror=true;}
  else{float e=wet>.5?1.333:.7502,z=sqrt(max(0.,1.-e*e*(1.-c*c)));d=normalize(d*e+n*(e*c-z));o=p-n*2e-3;wet=1.-wet;}
}
// Returns 0 if the ray has come through the lacquer to the color below it, 1 if it went straight on through a pane, and 2 if it was turned.
int atGlass(Spot s,INOUT(vec3) o,INOUT(vec3) d,float t,INOUT(vec3) left,INOUT(bool) mirror,uint use){
  bool out_=s.matter==4.&&!s.front;float c=max(-dot(s.n,d),.01),f=bends(c,out_?1.5:.6667);if(s.matter==3.)f=2.*f/(1.+f);
  if(out_)left*=exp(-t*.9*(1.-s.color));
  if(dice(use+2u).x<f){d=reflect(d,s.n);if(dot(d,s.face)<.005)d=normalize(d+s.face*(.01-dot(d,s.face)));o=s.at+s.face*4e-4;mirror=true;return 2;}
  if(s.matter==3.){left*=mix(vec3(1.),s.color,.75);o=s.at+d*1e-3;return 1;}
  if(s.matter==4.){float e=out_?1.5:.6667,z=sqrt(max(0.,1.-e*e*(1.-c*c)));d=normalize(d*e+s.n*(e*c-z));o=s.at-s.face*4e-4;mirror=true;return 2;}
  return 0;
}

// ---------------------------------------------------------------- the eye

uniform vec3 camX,camY,camZ;uniform vec2 tanHalf,size;uniform vec2 lensing;      // the three directions of the camera, half of the picture at a distance of one meter, the picture in pixels, and the lens: how wide it is open, and how far away everything is sharp
// #region eye
// A ray through the pixel. With an open lens it begins somewhere on the lens and goes to the point that has to be sharp.
void eyeRay(vec2 pixel,OUT(vec3) o,OUT(vec3) d){
  vec2 a=dice(901u),b=dice(902u),q=(pixel+a)/size*2.-1.;       // somewhere in the pixel, so that edges become smooth
  o=eye;d=camX*(q.x*tanHalf.x)+camY*(q.y*tanHalf.y)-camZ;      // one meter forwards
  if(lensing.x>0.){vec3 sharp=o+d*lensing.y;float r=lensing.x*sqrt(b.x),w=2.*PI*b.y;o+=camX*(r*cos(w))+camY*(r*sin(w));d=sharp-o;}
  d=normalize(d);
}
// #endregion

// ---------------------------------------------------------------- the path

uniform vec3 sunLight;uniform float sunWide,skyLight,cut;uniform int lampCount,turnsMost;
// Everything that a path finds out: its light, and what the eye sees first, through panes and in mirrors: the color there, with the glow of the surface itself, and how much it shines. square is the light, squared.
struct Found{vec3 light,color;float shine,square;};
vec3 looksOf(Spot s){return s.color+kept(s.glow,1.6);}
float shineAt(Spot s){return gray(s.glow)>0.?min(1.,copyAt(s.copy*11+8).w):0.;}

// #region follow
// Several paths of one pixel, one after another, and all in one loop. A card works on many pixels in step: in a loop for one path, all of them would wait for the longest one. Here, whoever has finished begins with the next.
Found follow(vec2 pixel,int several){
  Found all;all.light=all.color=vec3(0.);all.shine=all.square=0.;
  Found F;F.light=vec3(0.);F.color=vec3(1.);F.shine=F.square=0.;
  vec3 o=vec3(0.),d=o,left=vec3(1.),wait=vec3(0.),od=d,oo=o;  // left: how much of the light at the far end would still reach the eye. wait: what a question brings if the answer is yes
  float reach=FAR,sure=0.,gone=0.,wet=0.,nextWet=0.,wax=0.;   // sure: whatever stops the light nearer than this stops it for good
  int target=-2,turns=0,steps=0,done=-1;uint use=0u;bool over=true,asks=false,sharp=true,seen=false,last=false,mirror=false;      // sharp: since the last matte place there were only mirrors, so whatever shines may be counted
  vec3 waxTint=vec3(1.);
  for(int k=0;k<9999;k++){
    if(over||steps>=STEPS){                                   // a path has ended. Write down what it has brought, and begin the next one
      if(done>=0){float g=gray(F.light);if(g>=0.&&g<1e9){all.light+=F.light;all.square+=g*g;}all.color+=F.color;all.shine+=F.shine;path+=1u;}
      done++;if(done==several)break;
      eyeRay(pixel,o,d);
      F.light=vec3(0.);F.color=vec3(1.);F.shine=0.;left=waxTint=vec3(1.);reach=FAR;sure=gone=wax=0.;wet=nextWet=waterY>-90.&&o.y<waterY?1.:0.;
      target=-2;turns=steps=0;use=0u;over=asks=seen=last=mirror=false;sharp=true;
    }
    steps++;
    Hit h=nearest(o,d,reach,asks?sure:0.);
    float t=h.tri<0?reach:h.t;bool surface=false,drop=false,meets;
    if(waterY>-90.&&abs(d.y)>1e-5){float w=(waterY-o.y)/d.y;if(w>1e-3&&w<t){t=w;surface=true;}}
    vec3 p=o+d*t;Spot s;s.matter=-1.;s.hole=false;                         // meets: this ray has come to a surface, and somebody wants to know how it looks there

    if(asks){                                                 // this ray is a question: does the light of the sun, or of a lamp, arrive here?
      wait*=wet>.5?exp(-wetting.w*t*(1.3-wetting.xyz)):vec3(exp(-airUpTo(o,d,min(t,60.))));
      if(surface){wait*=.96;o+=d*(t+2e-3);reach-=t;sure-=t+2e-3;wet=1.-wet;continue;}
      meets=h.tri>=0&&(h.sheer||h.copy==target);              // everything else is simply in the way
      if(h.tri<0&&target==-1)F.light+=kept(wait,cut);
    }else{

    use+=8u;
    // Does the light meet a drop of mist on this way, or a grain in the water, before it comes to the surface?
    if(wax<.5){
      float most=min(t,h.tri<0?55.:FAR);if(wet<.5)most=airEnd(o,d,most);float all=wet>.5?wetting.w*most:airUpTo(o,d,most),share=1.-exp(-all);
      if(share>1e-4){
        vec2 u=dice(use+1u);float q=wet>.5?share:max(share,turns==0?.4:0.);      // from the eye, at least two of five paths look into the air
        if(u.x<q){float even=all/most,z=-log(1.-u.y*share)/even;p=o+d*z;float way=wet>.5?wetting.w:airAt(p.y),upTo=wet>.5?all*z/most:airUpTo(o,d,z);
          left*=way*exp(-upTo)/(even*exp(-even*z)/share)/q*(wet>.5?wetting.xyz:airTint.xyz);drop=true;t=z;}
        else left*=(1.-share)/(1.-q);
      }
    }
    if(!drop&&surface){                                        // the surface of the water: a mirror, or a window
      if(wax>.5)STOP
      gone+=t;bool m=false;atWater(o,d,t,wet,m,use);if(m)sharp=mirror=true;
      if(turns>0)turns++;if(turns>turnsMost)STOP continue;
    }
    if(!drop&&h.tri<0){                                        // out into the open
      if(wax>.5)STOP
      bool straight=sharp&&turns==0;float z=0.;vec3 c=straight||far<.5?heavenOf(d,z)*(straight?1.:skyLight):skyColor(d)*skyLight;if(sharp&&mirror&&dot(d,sunDir)>1.-sunWide)c+=sunLight/(2.*sunWide);
      if(!seen){F.shine=z;F.color=kept(c,6.);}
      F.light+=kept(left*c,turns==0?6.:cut);STOP
    }
    meets=!drop;if(meets)gone+=t;
    }

    if(meets)s=spotOf(h,o,d,asks?t:max(gone,t));
    if(asks){                                                 // the answer. After that the path goes on where it was
      if(meets){
        if(s.hole||s.matter==3.){if(!s.hole)wait*=mix(vec3(1.),s.color,.75)*(1.-bends(abs(dot(s.n,d)),.6667));o=s.at+d*1e-3;reach-=t;sure-=t+1e-3;continue;}
        if(h.copy==target)F.light+=kept(wait*s.glow,cut);
      }
      if(last)STOP
      asks=false;o=oo;d=od;reach=FAR;wet=nextWet;continue;
    }
    if(meets){
      if(s.hole){o=s.at+d*1e-3;continue;}
      if(wax>.5){                                              // inside of wax: wander from grain to grain until the way out is found
        vec2 u=dice(use+3u);float z=-log(1.-u.x)*WAX;
        if(z<t&&wax<15.){left*=waxTint;wax+=1.;o+=d*z;d=anywhere(dice(use+4u));gone-=t;continue;}
        s.n=-s.n;s.face=-s.face;s.color=vec3(1.);s.matter=0.;s.glow=vec3(0.);wax=0.;s.off=s.at;
      }
      if(gray(s.glow)>0.&&(sharp||copyAt(h.copy*11+10).y<0.))F.light+=kept(left*s.glow,turns==0?1.6:cut);
      if(s.matter==3.||s.matter==4.||s.matter==6.){            // glass and lacquer: the surface is a mirror for a part of the light
        bool m=false;int way=atGlass(s,o,d,t,left,m,use);if(m)sharp=mirror=true;
        if(way==1)continue;
        if(way==2){if(turns>0)turns++;if(turns>turnsMost)STOP continue;}
      }
      if(!seen){seen=true;F.color=looksOf(s);F.shine=shineAt(s);}
    }else if(!seen){seen=true;F.color=vec3(1.);}

    // Here the light changes its direction. First ask the sun or a lamp, then go on in a direction that chance has chosen. At the last bounce, asking is all.
    turns++;if(turns>turnsMost)STOP last=last||turns==turnsMost;
    vec3 v=-d;vec2 a=dice(use+3u),b=dice(use+4u);bool bright=!drop&&s.matter==2.&&s.rough<.12;
    vec3 start=drop?p:s.off;
    if(!bright&&!(s.matter==5.&&!drop)){
      // The sun
      vec3 ls=sunDir,gs=vec3(0.);float sunny=0.;
      if(gray(sunLight)>0.){ls=inCone(sunDir,sunWide,b);gs=(drop?vec3(.25*ahead(dot(d,ls))):giveOf(s,v,ls))*sunLight;sunny=gray(gs);}
      // The lamps: up to eight apply, and one is taken. The more light it could give here, the more likely.
      float sum=0.,best=0.,turn=a.x;int tries=min(lampCount,8);vec4 one=vec4(0.);int who=-1;
      for(int i=0;i<tries;i++){
        int q=min(int((float(i)+a.y)/float(tries)*float(lampCount)),lampCount-1);vec4 L=lampAt(q*2),M=lampAt(q*2+1);vec3 w=L.xyz-start;float z=dot(w,w),wide=z>L.w*L.w*1.0001?1.-sqrt(1.-L.w*L.w/z):2.;
        float c=drop?.25*ahead(dot(d,w)/sqrt(z)):s.matter==1.?.5:clamp(dot(s.n,w)/sqrt(z)+L.w/sqrt(z),.0,1.);float g=2.*wide*c*gray(M.xyz);
        sum+=g;if(g>0.&&(lampCount==1||turn*sum<g)){turn=turn*sum/g;best=g;one=L;who=int(M.w);}else if(sum>0.)turn=(turn*sum-g)/max(sum-g,1e-20);
      }
      sum*=float(lampCount)/float(max(tries,1));
      float chance=sum>0.?sum/(sunny+sum):0.;chance=sunny>0.&&sum>0.?clamp(chance,.15,.85):chance;
      if(sunny+sum>0.){
        bool lamp=dice(use+5u).x<chance;asks=true;
        if(!lamp){wait=left*gs/(1.-chance);oo=start;o=start;od=ls;d=ls;reach=sure=FAR;target=-1;}
        else{vec3 w=one.xyz-start;float z=dot(w,w);bool inside=z<=one.w*one.w*1.0001;float wide=inside?2.:1.-sqrt(1.-one.w*one.w/z);
          vec3 l=inside?anywhere(b):inCone(w/sqrt(z),wide,b);wait=left*(drop?vec3(.25*ahead(dot(v,-l))):giveOf(s,v,l))*(2.*wide*(lampCount==1?1.:sum/max(best,1e-20))/chance);
          o=start;d=l;reach=sqrt(z)+one.w;sure=sqrt(z)-1.001*one.w;target=who;if(gray(wait)<=0.)asks=false;}
        if(asks&&!drop&&dot(d,s.face)<=0.&&s.matter!=1.)asks=false;
      }
    }
    if(last&&!asks)STOP
    // The way on
    vec2 u=dice(use+6u);vec3 on;nextWet=wet;sharp=mirror=false;
    if(drop)on=aheadOf(-v,u);
    else if(s.matter==1.){bool through=dice(use+7u).x<.5;on=likely(through?-s.n:s.n,u);left*=s.color*(through?vec3(1.,1.,.62):vec3(1.));}
    else if(s.matter==2.){vec3 m=tinyMirror(v,s.n,s.rough,u);on=reflect(-v,m);if(dot(on,s.face)<=0.){if(!asks)STOP last=true;}left*=toWhite(s.color,dot(v,m))*lean(max(dot(s.n,on),0.),s.rough);sharp=mirror=bright;}
    else if(s.matter==5.){on=likely(-s.n,u);waxTint=1.-exp(-5.094*s.color+2.612*s.color*s.color-4.318*s.color*s.color*s.color);wax=1.;}
    else{on=likely(s.n,u);left*=s.color;}
    if(!drop&&s.matter!=1.&&wax<.5&&dot(on,s.face)<=0.){on=reflect(on,s.face);}
    // Whoever carries little light may stop here. Those that go on carry more, so that nothing is lost on average.
    if(turns>2){float stay=clamp(max(left.x,max(left.y,left.z)),.05,.95);if(dice(use+7u).y>stay){if(!asks)STOP last=true;}left/=stay;}
    bool in_=!drop&&dot(on,s.face)<0.;vec3 from=(in_?s.at:start)+(drop?vec3(0.):(in_?-s.face:s.face)*(4e-4+gone*2e-5));
    if(asks){oo=from;od=on;if(!drop)o=dot(d,s.face)<0.?s.at-s.face*(4e-4+gone*2e-5):o+s.face*(4e-4+gone*2e-5);}else{o=from;d=on;reach=FAR;}
  }
  return all;
}
// #endregion

// #region looks
// What would the eye see here, if the light that arrives everywhere were 1? Paths of light are followed for a few pixels only. This is asked for every pixel, because it costs one ray.
// The last number says how much the place shines by itself. Mist, water and glass take the same shares as on the paths above.
vec4 looksAt(vec3 o,vec3 d){
  float air=0.,through=1.,wet=o.y<waterY?1.:0.,gone=0.;uint use=0u;bool mirror=false;vec3 left=vec3(1.);
  for(int k=0;k<14;k++){
    Hit h=nearest(o,d,FAR,0.);float t=h.tri<0?FAR:h.t;bool surface=false;use+=8u;
    if(waterY>-90.&&abs(d.y)>1e-5){float w=(waterY-o.y)/d.y;if(w>1e-3&&w<t){t=w;surface=true;}}
    float most=min(t,h.tri<0?55.:FAR);if(wet<.5)most=airEnd(o,d,most);float share=1.-exp(-(wet>.5?wetting.w*most:airUpTo(o,d,most)));
    if(share>1e-4){float q=wet>.5?share:max(share,.4);air+=through*q;through*=1.-q;}
    gone+=t;
    if(surface){atWater(o,d,t,wet,mirror,use);continue;}
    if(h.tri<0){float z=0.;vec3 c=heavenOf(d,z);if(mirror&&dot(d,sunDir)>1.-sunWide)c+=sunLight/(2.*sunWide);return vec4(air+through*kept(c,6.),through*z);}
    Spot s=spotOf(h,o,d,gone);if(s.hole){o=s.at+d*1e-3;continue;}
    if((s.matter==3.||s.matter==4.||s.matter==6.)&&atGlass(s,o,d,t,left,mirror,use)>0)continue;
    return vec4(air+through*looksOf(s),through*shineAt(s));
  }
  return vec4(vec3(air),0.);
}
// #endregion

// The hidden pictures of the printer: the way straight through the middle of the pixel. In still water and in glass it goes on into the mirrored world.
void hiddenOf(vec2 pixel,OUT(vec4) shape,OUT(vec4) hint){
  vec2 q=(pixel+.5)/size*2.-1.;vec3 o=eye,d=normalize(camX*(q.x*tanHalf.x)+camY*(q.y*tanHalf.y)-camZ);float gone=0.,near_=1.,pane=0.;vec3 turned=vec3(0.);bool under=false;
  shape=vec4(0.,0.,0.,1000.);hint=vec4(1./255.,0.,0.,.02);
  for(int k=0;k<10;k++){
    Hit h=nearest(o,d,FAR,0.);float t=h.tri<0?FAR:h.t;
    if(waterY>-90.&&!under&&d.y<-1e-5&&o.y>waterY){float w=(waterY-o.y)/d.y;if(w<t){float c=-d.y,f=bends(max(c,.02),.7502);bool shallow=h.tri>=0&&(t-w)*c<.5;o+=d*w;gone+=w;under=true;
      if(shallow||f<.12){o+=d*1e-3;continue;}d.y=-d.y;turned=vec3(0.,1.,0.);near_=f;continue;}}
    if(h.tri<0)return;
    gone+=t;Spot s=spotOf(h,o,d,gone);if(s.hole){o=s.at+d*1e-3;continue;}
    if(s.matter==3.&&abs(dot(s.n,d))>.17){o=s.at+d*1e-3;continue;}      // a pane is drawn only at its edge
    vec3 n=s.n;if(turned.y>.5)n.y=-n.y;                       // a world in the mirror is turned upside down
    float far_=gone*dot(normalize(camX*(q.x*tanHalf.x)+camY*(q.y*tanHalf.y)-camZ),-camZ);
    shape=vec4(pack(normalize(vec3(dot(n,camX),dot(n,camY),dot(n,camZ)))),turned.y>.5?fract(s.who+.37):s.who,far_);
    float u=s.along+.03*sin(6.2832*s.across),w=s.across,way=mod(s.tone,16.);vec2 gw=s.gw,gu=s.gu+.1885*cos(6.2832*w)*gw,pace=s.pace;
    if(way<.5)way=usual[int(s.look+.5)];
    if(s.look==6.){                                            // land has layers in place of these two numbers
      vec3 cu=vec3(.10,.55,.07),cw=vec3(.31,.06,.27),a=across_*gone,b=up_*gone;float g=dot(d,s.face);a-=d*(dot(a,s.face)/g);b-=d*(dot(b,s.face)/g);
      float steep=smoothstep(.20,.34,1.-n.y);if(mod(s.tone,16.)<.5)way=steep>.5?3.:9.;u=dot(s.at,cu);w=dot(s.at,cw);gu=vec2(dot(a,cu),dot(b,cu));gw=vec2(dot(a,cw),dot(b,cw));
      pace=vec2(length(cu-dot(cu,s.n)*s.n),length(cw-dot(cw,s.n)*s.n));
    }
    vec3 a=across_*gone,b=up_*gone;float g=dot(d,s.face);a-=d*(dot(a,s.face)/g);b-=d*(dot(b,s.face)/g);
    float wide=far_*length(across_),close_=s.look==6.?1.:.5,fu=inPixels(gu,pace.x,wide,close_,a,b),fw=inPixels(gw,pace.y,wide,close_,a,b);
    here=pixel;float round_=ruled(u,fu,w,fw),along_=ruled(w,fw,u,fu),both=max(along_,round_-.42),lines=way==4.?along_:way==5.?both*min(1.,both+.42):round_;
    hint=vec4((way+16.*floor(s.tone/16.))/255.,lines,gray(s.glow)>0.?-1.:near_,fract(atan(gw.x,-gw.y)/3.14159+1.));return;
  }
}
`
