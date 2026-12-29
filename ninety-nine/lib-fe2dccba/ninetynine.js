// The look of Ninety-Nine: black ink on white paper, most of it empty, and rarely a second printing in one flat color, red or yellow.
//   show(part, place('Ninety-Nine').gloom(ninetynine({ seed: 1, dark })))
// It has the same doors as the look of the dark halls (gloom.js) and takes over from there whatever has nothing to do with taste: the lamp in the hand and its shadows, the small lamps, how eyes get used to the dark, figures as filled shapes, what one sees close to a wall. Light, sky, water and ink are its own.
// A night has three states, and each of them is a number between 0 and 1: oxen, the hour in which the paper itself is red, sunPower, the morning with black lines on white paper, and for everything in between the night. dread closes the picture.
import { asks, resolve } from './core.js'
import { SPIRAL } from './whorl.js'
import { color } from './palettes.js'
import { handmade, STROKE, MARKS, SOMEBODY } from './press.js'
import { gloom, surface, shared as dim } from './gloom.js'
import { HAIR } from './hair.js'
import { CONE } from './dark.js'
import * as T from '../vendor/three.module.min.js'

const uni = value => ({ value }), hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }
// Everything there is to print with: ink, paper, a few plain grays for whatever lies in the fog, and one of two colors, red or yellow, never both in one view. dim: what stands far away in the red hour.
export const INKS = { ink: '#0b0a0a', night: '#2b2b2b', fog: '#595959', far: '#8a8a8a', near: '#b4b4b3', paper: '#ffffff', red: '#d8231a', dim: '#7a140f', yellow: '#d9a92e' }
const glsl = hex => `vec3(${[1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(',')})`
// This world is empty first. A surface is solid black or blank paper, with a clean edge between the two, and only at some places does this edge fray into lines. A thing can say that it matters: then the lines gather on it. It can also say that nobody shall draw a line on it.
export const matters = (thing, how = 1) => thing.printed({ darker: how }), quiet = thing => thing.printed({ darker: -1 })
// SMALL: the darker of white things that are small, and of which there are many (smallones.js). From a few meters on the pen that goes around them is a fine one, or a crowd of them would become a black mass of lines.
export const SMALL = -4 / 7
// contoured(thing): this one is somebody. In the dark and in the red hour a thin white line goes all the way around him, because black before black is nobody. The bodies of all crowds (throng.js) have it by themselves.
export const contoured = thing => thing.printed({ darker: SOMEBODY })

// #region air
// What all programs know. Fog and sky are one thing: far away everything becomes the sky behind it. All tones are meant for the eye, from 0 to 1, and the card gets them as light.
const AIR9 = `
uniform float oxen,dread,rain,ridges,dusk,burning,gilded;uniform vec3 moonDir,headAt;uniform vec4 echo,dryAt,dryBox;
float inked(float t){return pow(max(t,0.),2.2);}
// How much fog lies between the eye and something d meters away? y: how high the way to it lies. The fog lies low, in the fields and at the foot of the hills, and whatever is high stands clear and black above it. In the morning it is close, and reaches higher, but it never swallows a thing: whatever is far away keeps one pale gray.
float murk(float d,float y){float low=mix(.03+.97*exp(-max(0.,y-1.6)*.17),.30+.70*exp(-max(0.,y-2.)*.050),sunPower);return min(mix(1.,.66,sunPower),1.-exp(-(.55+.45*mist)*low*mix(max(0.,d-16.)/84.,max(0.,d-13.)/40.,sunPower)));}
// The sky has two tones, a dark one and that of the fog, which lies above the ground and around the moon. Its edge is large and quiet.
float skyTone(vec3 d){
  float up=d.y,m=acos(clamp(dot(d,moonDir),-1.,1.)),a=atan(d.x,-d.z);vec2 round_=d.xz/max(length(d.xz),1e-3);float bank=.62*noise(vec2(round_.x*2.1+round_.y*1.4+time*.006,up*6.+round_.y*2.2))+.38*noise(vec2(round_.x*5.3-round_.y*3.6+3.,up*15.+round_.y*4.-time*.01));
  float night=.15+.24*smoothstep(.30,.04,up+.34*(bank-.5))+.30*exp(-m*m*15.)*(.45+1.1*bank);vec2 c_=vec2(dot(d,normalize(vec3(-moonDir.z,0.,moonDir.x))),up-moonDir.y)/.071;float cut_=min(abs(c_.y+.30-.05*sin(c_.x*2.3))-.085*sqrt(max(0.,1.-(c_.x+.5)*(c_.x+.5)))+.022,abs(c_.y+.52+.03*sin(c_.x*3.1))-.060*sqrt(max(0.,1.-(c_.x-.62)*(c_.x-.62)*2.2))+.022);night=mix(min(night,.50),1.,smoothstep(.074,.071,m)*smoothstep(-.012,.012,cut_));          // two thin clouds before the moon, each a stroke with a tip
  night=mix(night,.62+.20*smoothstep(.26,.02,up+.3*(bank-.5)),dusk);          // the last light: one pale gray, and the moon is not there yet
  return mix(night,.97,sunPower);
}
vec3 skyColor(vec3 d){return mix(vec3(inked(skyTone(d))),vec3(.62,.0006,.0004),oxen);}`
export const shared = t => dim(t).replace(/float murk\(float d,float y\)\{[^\n]*\}/, () => '').replace(/vec3 skyColor\(vec3 d\)\{[\s\S]*?\n\}/, () => AIR9)
// #endregion

// #region light
// By night only the moon gives form: what looks at it is paper, everything else is black. The paper lantern makes a small circle in which everything is a thing. In the red hour hardly a thin edge of light is left, and in the morning only what lies underneath is not white. T_: the tone.
const LIGHT9 = `
  vec3 tl_=torch.xyz-vP;float tr_=max(length(tl_),.05),beam_=0.,hand_=0.,shut_=0.,day_=0.;
  if(torch.w>.001&&tr_<torchReach){tl_/=tr_;float edge_=smoothstep(torchReach,torchReach*.60,tr_+2.6*(noise(vP.xz*.9+vP.y)-.5)+1.3*(noise(vP.xz*3.7+vP.y*2.)-.5)),open_=torchMapped>.5&&dot(-tl_,torchDir.xyz)>torchDir.w?unhidden(vP,n,tl_,tr_):1.;hand_=min(1.,torch.w)*edge_*open_*(.26+.74*smoothstep(-.10,.60,dot(n,tl_)));shut_=smoothstep(.04,.30,hand_);beam_=hand_;}
  float own_=glow;glow=felt(glow,mood_,vP,shut_,day_);
  float l_=lum3(tint),red_=smoothstep(.60,.90,1.-tint.g/max(tint.r,.002))*step(.03,tint.r),yel_=(1.-red_)*smoothstep(.55,.80,1.-tint.b/max(tint.g,.002))*step(.03,tint.r),A_=smoothstep(.003,.014,max(l_,red_))*(.42+.58*sqrt(l_));
  float facing=dot(n,sunDir),sky=.5+.5*n.y,sun=0.,lit=0.,m_=dot(n,moonDir),T_=A_*(look==6.?.05:.05+.89*smoothstep(-.10,.80,m_));
  T_*=1.-.62*oxen;if(dusk>.22&&dusk>.22+.56*noise(vP.xz*.045+vP.y*.05+11.))T_=max(T_,A_*(look==6.?.62:.24+.62*smoothstep(-.2,.9,n.y+.3*dot(n.xz,vec2(-.5,-.6)))));          // the dark does not come everywhere at once. It takes one piece of the ground after the other
T_=max(T_,A_*1.08*hand_);T_=mix(T_,look==6.?1.:smoothstep(.02,.15,max(l_,red_))*mix(.42,1.25,smoothstep(-.90,.05,n.y+.35*dot(n.xz,vec2(.6,.5)))),sunPower);
  if(tone>7.5&&tone<8.5&&exact_<0.)T_=smoothstep(.04,.30,l_);          // eyes, teeth, a button, the seam of a coat: they are white in every light, and that is what one meets
  vec2 gx_=dFdx(vP.xz),gy_=dFdy(vP.xz);if(look==6.)for(int i=0;i<8;i++)if(rings[i].w<0.){vec2 q_=vP.xz-rings[i].xy;float l=max(length(q_),.01),t_=rings[i].z,e_=abs(dot(q_/l,gx_))+abs(dot(q_/l,gy_)),r_=.18+.95*t_,o_=min(abs(l-r_),abs(l-r_*.58)+.3*step(r_,.5)),h_=max(.012*-rings[i].w*exp(-.22*t_),.55*e_);marked_=max(marked_,smoothstep(h_+.6*e_,h_-.3*e_,o_)*step(smoothstep(1.4,6.,t_),.12+.88*hash(vec2(floor(atan(q_.x,q_.y)*7.),float(i)+floor(r_<l?0.:3.)))));}          // rings on dry ground, for whoever stands in a water that nobody sees. They get thin, and then they are gone piece by piece
  if(exact_>=0.)T_=exact_;else if(marked_>0.)T_=mix(T_,T_<.36?.9:.05,marked_);
  vec3 c=vec3(inked(T_));`
const LAMPS9 = `vec3 lampSum=vec3(0.);for(int i=0;i<12;i++){vec3 d=lamps[i].xyz-vP;float r=length(d);if(lamps[i].w<=0.)break;if(r>5.5)continue;lampSum+=lamps[i].w*pow(1.-r/5.5,1.6)*smoothstep(-.1,.6,dot(n,d/max(r,.01)));}
  lampSum*=(1.-oxen)*(1.-sunPower);vec3 lamps_=lampSum,mine_=vec3(0.);if(exact_<0.)c=max(c,vec3(inked(A_*min(look==6.?.34:.9,lampSum.r))));
  //OWN`
// A color is flat. It has no light side and no dark side. And what one sees in the water is as pale as it is far away, like the thing itself.
const HUE9 = 'if(mirror>.5&&oxen<.5){float f_=murk(distance(vP,eye),.5*(vP.y+abs(eye.y))),t_=T_>.5?1.:0.;if(f_>.09)c=vec3(inked(mix(mix(t_*max(T_,.5),mix(.40,.80,dusk),f_),mix(.62+.38*t_,.81,smoothstep(.28,.58,f_)),sunPower)));}float dye_=bone_>.5?0.:exact_<0.?1.:exact_;c=mix(c,vec3(.69,.0004,.0004),red_*dye_);c=mix(c,vec3(.69,.39,.0004),yel_*dye_);outColor=vec4(c,glow);'          // what is black on a yellow paper stays black
// #endregion

// #region skins
// Surfaces that every thing can wear, as marks. exact_: this point is drawn by the surface itself, black (0) or paper (1), and nobody hatches it. bone_: it stays white even in the red hour. marked_: a line that is black on paper, and white in the black. wet_: a puddle.
//   hair      a black mass with lights cut out of it (hair.js). Only what is black in it is hair: a parting or a paper cord is white, and stays white in every light, and a comb is an ordinary thing
//   lit       paper with a light behind it, and with somebody between the two
//   blisters  small half round bumps of all sizes. They swell when it has been dark for a while
//   folds     cloth or wax that has run down, in layers that end in drops
//   eyes      a field of lids. By light they are shut, and one hardly sees them. When it has been dark for a while they open, one after the other, and all of them look at whoever looks at them. grain says how many there are: 1 is a hand wide
const SKINS = `
uniform vec4 rings[8];
float exact_=-1.,bone_=0.,marked_=0.,wet_=0.;
void hairy_(vec3 n,vec3 v){
  vec3 px_=dFdx(vP),py_=dFdy(vP);vec2 a=vec2(dFdx(vAt.x),dFdy(vAt.x)),b=vec2(dFdx(vAt.y),dFdy(vAt.y));vec3 T=(px_*b.y-py_*b.x)*(a.x*b.y-a.y*b.x<0.?-1.:1.),to=torch.xyz-vP;float d=max(length(to),.1),by_=torch.w>.001?smoothstep(torchReach,torchReach*.55,d):0.;
  exact_=dot(T,T)>1e-16?combed(vAt,normalize(T),n,v,normalize(by_>.2?to/d:mix(moonDir,vec3(.25,1.,.35),sunPower)),length(b)):0.;
}
void eyes_(vec3 n,vec3 v){
  vec3 lx=dFdx(vLocal),ly=dFdy(vLocal),wx=dFdx(vP),wy=dFdy(vP),N=normalize(cross(lx,ly));vec3 up=abs(N.y)>.88?vec3(0.,0.,1.):vec3(0.,1.,0.),R=normalize(cross(up,N)),U=cross(N,R);
  float a=dot(lx,lx),b=dot(lx,ly),d=dot(ly,ly),q_=1./max(a*d-b*b,1e-20);vec2 r2=vec2(dot(R,lx),dot(R,ly)),u2=vec2(dot(U,lx),dot(U,ly));vec3 Rw=(wx*(d*r2.x-b*r2.y)+wy*(a*r2.y-b*r2.x))*q_,Uw=(wx*(d*u2.x-b*u2.y)+wy*(a*u2.y-b*u2.x))*q_;
  float s=.15/max(.15,vData.y),px=sqrt(max(a,d)),best=9.,r=1.,h=0.;vec2 at=vec2(9.);vec3 c0=floor(vLocal/s-.5);
  for(int k=0;k<8;k++){vec3 c=c0+vec3(k&1,(k>>1)&1,k>>2);float h1=hash(c.xy+c.z*7.3),h2=hash(c.yz+c.x*3.1+9.),h3=hash(c.zx+c.y*5.7+4.);vec3 e=vLocal-(c+.5+.62*(vec3(h1,h2,h3)-.5))*s;float off=abs(dot(e,N))/(.52*s);if(off>1.)continue;
    float w=s*(.27+.20*h3)*sqrt(1.-off*off),t_=(h2-.5)*.7;vec2 q=mat2(cos(t_),-sin(t_),sin(t_),cos(t_))*vec2(dot(e,R),dot(e,U))/w;float l=length(q*vec2(1.,1.35));if(l<best){best=l;at=q;r=w;h=h1;}}
  if(best>1.35)return;
  float e=clamp(px/r*.8,.004,.5),dark_=(1.-smoothstep(.02,.20,torch.w>.001?1.-smoothstep(torchReach*.5,torchReach,distance(torch.xyz,vP)):0.))*(1.-sunPower),wake=dark_*smoothstep(.50,1.,pupil),o=smoothstep(h*.72,h*.72+.26,wake*.99)*step(.035,fract(time*.09+h*13.))*(.75+.35*fract(h*41.));
  float x=at.x,y=at.y+.05,bow=max(0.,1.-x*x),top=o*.60*bow*(1.+.22*x),low=-o*.30*bow*(1.-.18*x)-.07*bow*(1.-o),in_=smoothstep(-e,e,top-y)*smoothstep(-e,e,y-low)*step(abs(x),1.)*step(.02,o);
  vec2 g=vec2(dot(v,normalize(Rw+1e-9)),dot(v,normalize(Uw+1e-9)))*vec2(.62,.34);g=clamp(g,vec2(-.52,-.16),vec2(.52,.22));float di=length(vec2(x,y-.10*o)-g)/.36,ink_=0.;
  ink_=max(ink_,smoothstep(.40+e*2.8,.40-e*2.8,di));for(int k=0;k<3;k++)ink_=max(ink_,smoothstep(.035+e*2.8,.035,abs(di-.58-.17*float(k)))*step(e,.07));ink_=max(ink_,smoothstep(.07+e*2.8,.07,abs(di-1.02)));ink_*=1.-smoothstep(.13+e*2.,.13-e*2.,length(vec2(x+.10,y-.10*o-.13)-g)/.36*2.6);ink_=max(ink_,smoothstep(.20,.02,top-y)*.0);
  if(in_>.02){exact_=mix(0.,1.-ink_,in_);bone_=1.;}
  float lid=smoothstep(.055+e,.055,abs(y-top))*step(abs(x),1.06),under=smoothstep(.028+e,.028,abs(y-low))*step(abs(x),.98),fold=smoothstep(.020+e,.020,abs(y-top-.17-.10*o))*smoothstep(.92,.55,abs(x))+smoothstep(.014+e,.014,abs(y-low+.15+.06*o))*smoothstep(.75,.30,abs(x));
  if(in_<=.02)marked_=clamp(max(max(lid,under)*mix(.55,1.,o),fold*.8*mix(.35,1.,o)),0.,1.);else if(o>.05)exact_*=1.-max(lid,under*.7);
}
// Somebody behind lit paper. He stands where one stands oneself, does what one does, and comes a moment later. echo: where one was a moment ago, the height of one's feet there, and how far he has bent his head to the side. Whoever stands still for long enough sees that he does not.
void behind_(vec3 n,inout float glow){
  if(abs(n.y)>.35)return;vec2 to_=normalize(n.xz+1e-6),d=vP.xz-echo.xz;float off=abs(dot(d,to_));if(off>8.)return;float s=1.10+.05*off,x=dot(d,vec2(-to_.y,to_.x))/s,y=(vP.y-echo.y)/s,a=echo.w,e=max(.004,length(vec2(dFdx(x),dFdy(x))));
  vec2 h=vec2(x,y-1.37);h=mat2(cos(a),-sin(a),sin(a),cos(a))*h;float head=(length((h-vec2(0.,.170))/vec2(.086,.118))-1.)*.10,neck=max(abs(h.x)-.040,abs(h.y-.02)-.09),w=mix(.200,.150,smoothstep(1.28,.98,y));w=mix(w,.235,smoothstep(.92,.10,y))*sqrt(clamp((1.385-y)/.085,0.,1.));float body=max(abs(x)-w,y-1.385),in_=smoothstep(e,-e,min(min(head,neck),body));
  if(in_>.5){exact_=0.;glow=0.;}
}
// Blisters: half round bumps of all sizes, close together. Each has a thin line around it that is thick on the side away from the light, and one small light on top. By lantern they are flat and hardly to be seen.
void blisters_(inout vec3 n,vec3 v){
  vec3 lx=dFdx(vLocal),ly=dFdy(vLocal),wx=dFdx(vP),wy=dFdy(vP);float a=dot(lx,lx),b=dot(lx,ly),d=dot(ly,ly),q_=1./max(a*d-b*b,1e-20),s=.11/max(.15,vData.y),px=sqrt(max(a,d)),best=9.,r=1.,h=0.;vec3 at=vec3(0.),c0=floor(vLocal/s-.5);
  for(int k=0;k<8;k++){vec3 c=c0+vec3(k&1,(k>>1)&1,k>>2);float h1=hash(c.xy+c.z*7.3),h2=hash(c.yz+c.x*3.1+9.),h3=hash(c.zx+c.y*5.7+4.);vec3 e=vLocal-(c+.5+.7*(vec3(h1,h2,h3)-.5))*s;float w=s*(.16+.42*h3*h3),l=length(e)/w;if(l<best){best=l;at=e;r=w;h=h1;}}
  float swell=mix(.35,1.,smoothstep(.45,1.,pupil));if(best>1.||px>r*.6)return;vec2 g=vec2(dot(at,lx),dot(at,ly));vec3 out_=(wx*(d*g.x-b*g.y)+wy*(a*g.y-b*g.x))*q_/r;      // where on the bump this is, as a direction in the world
  vec3 to=torch.w>.001&&distance(torch.xyz,vP)<torchReach?normalize(torch.xyz-vP):mix(moonDir,normalize(vec3(-.4,.8,.3)),max(sunPower,dusk));float side=dot(normalize(out_+1e-6),to),e_=clamp(px/r,.01,.5),rim=smoothstep(.08+.16*max(0.,-side)+e_,.08+.16*max(0.,-side),1.-best);
  marked_=max(marked_,rim*mix(.6,1.,swell));vec2 z=vec2(length(out_-to*dot(out_,to)*.0-(to-n*dot(to,n))*.42));marked_=max(marked_,0.);n=normalize(n+out_*1.5*swell);if(z.x<.17*swell&&best<.9)exact_=1.;
}
// Folds: cloth or wax that has run down. Long lines from above to below that come together and part again, each ends in a drop. Between them it is round.
void folds_(inout vec3 n,vec3 v){
  vec3 lx=dFdx(vLocal),ly=dFdy(vLocal),N=cross(lx,ly);N/=max(length(N),1e-12);vec3 R=normalize(cross(vec3(0.,1.,0.),abs(N.y)>.9?vec3(0.,0.,1.):N)),wx=dFdx(vP),wy=dFdy(vP);float g=max(.15,vData.y),a=dot(lx,lx),b=dot(lx,ly),d=dot(ly,ly),q_=1./max(a*d-b*b,1e-20);vec2 r2=vec2(dot(R,lx),dot(R,ly));vec3 Rw=normalize((wx*(d*r2.x-b*r2.y)+wy*(a*r2.y-b*r2.x))*q_+1e-9);
  float round_=atan(vLocal.x,vLocal.z)*max(.12,length(vLocal.xz)),flat_=abs(vLocal.x)>abs(vLocal.z)?vLocal.z:vLocal.x,x=mix(round_,flat_,step(1.6,length(vLocal.xz)))*g/.13,y=vLocal.y*g,px=clamp(length(vec2(dFdx(vLocal.x),dFdy(vLocal.x)))*g/.13,.001,2.);
  x+=1.1*(noise(vec2(x*.31,y*1.3))-.5)+.5*(noise(vec2(x*.9+7.,y*3.1))-.5);float i=floor(x),f=fract(x)-.5,h=hash(vec2(i,floor(vData.x*50.)+1.)),h2=hash(vec2(i,7.)),run=y*(.7+.5*h2)+h*5.,end_=fract(run),alone=step(.45,h2);
  float line=smoothstep(.035+.07*(1.-end_)+px*1.3,.02+.06*(1.-end_),.5-abs(f))*mix(1.,step(.085,end_),alone);float down=(end_-.045)/((.7+.5*h2)*.13);line=max(line,alone*smoothstep(.05+px*1.4,.03,abs(length(vec2(f*mix(1.,1.7,smoothstep(-.05,.45,down)),down*.8))-.27))*step(abs(down),.62));
  marked_=max(marked_,line*smoothstep(.9,.35,px));n=normalize(n+Rw*f*1.5*smoothstep(.8,.2,px));
}`
export const skin = t => {
  let out = surface(t).replace(/\/\/ #region light\n[\s\S]*?\/\/ #endregion\n/, () => `// #region light\n${LIGHT9}\n  // #endregion\n`).replace(/vec3 lampSum=vec3\(0\.\);[\s\S]*?\/\/OWN/, () => LAMPS9)
  // What stands on its head or shows its inner side is lit from the side that one sees.
  out = out.replace('look>=10.&&!gl_FrontFacing)n=-n;', 'look!=6.&&!gl_FrontFacing)n=-n;').replace('else if(look==20.){', 'else if(look==21.){float h_=lum3(tint);if(h_>.6)exact_=bone_=1.;else if(h_<.12)hairy_(n,v);}else if(look==22.)eyes_(n,v);else if(look==23.)blisters_(n,v);else if(look==24.)folds_(n,v);else if(look==25.)behind_(n,glow);\n  else if(look==20.){').replace(/void main\(\)\{\n  if\(abs\(mirror/, m => HAIR + SKINS + '\n' + m)
  out = out.replace('if(max(scratch_,smooth_)>.45)way=tone=8.;', 'if(exact_>=0.)way=tone=bone_>.5?8.:14.;else if(look==6.&&wet_>.5)way=tone=9.;')
  // The sign of the number says whether this is somebody. The ink sees it where it looks for edges anyway.
  out = out.replace('order>0.?order:vData.x', '(tone>14.5||vData.w>4095.5?-1.:1.)*(order>0.?order:vData.x)')
  out = out.replace(/float far_a=airAmount\(vP\)[^\n]*?outColor=vec4\(c,glow\*\(1\.-far_a\)\);/, () => HUE9)
  // What shines is flat as well. And only things nearby get lines that follow their form, each of them one kind: the ground has none, and nobody sees them from far away.
  out = out.replace(/  vec3 lamp=mix\(tint\*\.95[\s\S]*?  c=mix\(c,lamp\*\(1\.\+\.25\*glow\),clamp\(glow\*1\.2,0\.,1\.\)\);/, () => '  c=mix(c,tint,clamp(glow*1.2,0.,1.));')
  out = out.replace(/bool drawn_=[^\n]*?along_=ruled\(w,fw,u,fu\);/, () => 'if(look!=6.){if(mirror<.5&&wide<40.*perPixel){vec4 k_=runs_?vec4(w,fw,u,fu):vec4(u,fu,w,fw);along_=round_=ruled(k_.x,k_.y,k_.z,k_.w);}}')
  return out
}
// #endregion

// #region hills
// Where the other world has a hall, this one has a valley: three ridges, one behind the other, each of them one flat shape, and fog at their feet. They stand on rings around the middle of the land, so near ones move against far ones when somebody walks. The nearer two carry trees.
const RINGS = [[760, 150, 2.6], [410, 86, 5.1], [185, 27, 11.3]], TONES9 = { night: [.180, .060, .030], dusk: [.64, .34, .06], morning: [.83, .83, .80], red: [.52, .92, 1] }
const HILLS = shared => `${shared}
in vec3 vP;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;
float crest(float a,float k,float f){vec2 q=vec2(cos(a),sin(a))*f+ridges*3.7+k*11.;float n=1.-abs(2.*noise(q)-1.);return .55*n*n+.30*noise(q*2.3+5.)+.15*noise(q*5.1+9.);}
void main(){
  vec3 d=normalize(vP-eye);float t=skyTone(d),black=0.;
  ${RINGS.map(([R, high, f], k) => `{float R=${R}.,b=dot(eye.xz,d.xz),q=dot(d.xz,d.xz),D=b*b-q*(dot(eye.xz,eye.xz)-R*R);if(D>0.){float s=(-b+sqrt(D))/max(q,1e-4),a=atan(eye.x+d.x*s,-eye.z-d.z*s),y=eye.y+d.y*s,h=${(high * .30).toFixed(1)}+${high}.*crest(a,${k}.,${f.toFixed(1)});${k ? `{float w=a*R/${(5.6 - 1.2 * k).toFixed(1)},i=floor(w),x=fract(w)-.5,u=hash(vec2(i,${k}.));h+=(${(13 - 4.5 * k).toFixed(1)}*u+2.)*max(0.,1.-abs(x)*(2.4+1.4*u))*step(.30,u);}` : ''}float on=smoothstep(-1.,1.,(h-y)/max(fwidth(y),.05)),foot=smoothstep(${(high * .60 + 8).toFixed(1)},${(high * .10).toFixed(1)},y+${(high * .34).toFixed(1)}*(noise(vec2(cos(a),sin(a))*${(f * 1.6).toFixed(1)}+vec2(y*.02+time*.010,3.))-.5));t=mix(t,mix(mix(mix(${TONES9.night[k].toFixed(3)},${TONES9.dusk[k].toFixed(3)},dusk),${TONES9.morning[k].toFixed(3)},sunPower),mix(mix(.40,.80,dusk),1.,sunPower),foot),on);black=mix(black,mix(${TONES9.red[k].toFixed(2)},${(.12 * k).toFixed(2)},foot),on);}}`).join('\n  ')}
  outColor=vec4(mix(vec3(inked(t)),vec3(.62*(1.-min(black,.98)),.0006,.0004),oxen),0.);outShape=vec4(0.,0.,0.,1000.);outHint=vec4(8./255.,0.,0.,.02);
}`
export class Hills {
  constructor(given, uniforms) { const four = () => Array.from({ length: 24 }, () => new T.Vector4()), two = () => Array.from({ length: 24 }, () => new T.Vector2()); Object.assign(this, { given, group: new T.Group(), own: { deeply: uni(1), plain: uni(0), storey: uni(1), posts: uni(four()), storeys: uni(two()), postsMany: uni(0), ridges: uni(1) } }); this.group.name = 'hills'; Object.assign(uniforms, this.own); this.to(given.seed) }
  to(seed) { this.own.ridges.value = 1 + seed % 97; return this }
  build(common, uniforms, shared) {
    this.leave(); const g = new T.BoxGeometry(2, 2, 2)
    const m = this.mesh = new T.Mesh(g, new T.ShaderMaterial({ ...common, side: T.BackSide, depthWrite: false, uniforms, vertexShader: 'uniform vec3 eye;out vec3 vP;void main(){vP=eye+position*600.;vec4 p=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}', fragmentShader: HILLS(shared) })); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = 90; this.group.add(m); return this.group
  }
  tend() {} blocks() {}
  leave() { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null } }
}
// #endregion

// #region water
// A flooded field is one flat tone, that of the sky, and what stands behind it is black in it. Here and there a drop makes a ring. In the red hour it is red.
const WET9 = `
uniform vec4 rings[8];uniform float perPixel;
void main(){
  vec2 w=vP.xz;vec3 v=eye-vP;float far_=length(v);v/=far_;float px=far_*perPixel/max(.05,v.y),near_=smoothstep(30.,10.,far_);vec2 bend=vec2(0.);float edge=0.;
  if(near_>0.){float s=1.9;vec2 g=w/s,i=floor(g);float h=hash(i+7.),every=1.6+3.*h,n=floor(time/every+h*9.),age=fract(time/every+h*9.);vec2 q=(fract(g)-.5-.5*(vec2(hash(i+n*1.7+3.),hash(i-n*2.3+11.))-.5))*s;float l=max(length(q),.01),r=.05+.55*age,e=l-r,a=(1.-age)*step(1.-.24*rain,hash(i+n*.7+5.)),th=max(.0045,fwidth(l)*.62);edge=a*(smoothstep(th*1.5,th*.5,abs(e))+.55*smoothstep(th*1.4,th*.4,abs(e+.12))*step(.14,r))*smoothstep(.30,.10,fwidth(l));bend=q/l*a*sin(e*40.)*exp(-e*e*300.);}
  for(int i=0;i<8;i++)if(rings[i].w>0.){vec2 q=w-rings[i].xy;float l=max(length(q),.02),r=.25+1.15*rings[i].z,e=l-r;edge+=rings[i].w*exp(-.7*rings[i].z)*exp(-pow(e/max(.03,px),2.));}
  float slow=noise(vec2(w.x*.7+time*.05,w.y*2.6))-.5;vec4 h=mirrorView*vec4(vP,1.);vec2 uv=h.xy/h.w*.5+.5;vec3 r=textureLod(reflection,clamp(uv+(bend*.05*near_+vec2(slow*.006,slow*.003)),.002,.998),0.).rgb;
  float deep=6.;vec2 lu=(w-landAt)/landSize+.5;
  if(hasLand>1.5){vec2 a=abs(w-focus.xz);if(max(a.x,a.y)<landSize*.5-17.)deep=waterY-textureLod(landMap,w/landSize,0.).r;}else if(hasLand>.5&&max(abs(lu.x-.5),abs(lu.y-.5))<.5)deep=waterY-textureLod(landMap,lu,0.).r;
  if(deep>30.)discard;
  vec3 c=r*mix(.86,1.,max(sunPower,oxen));float light_=smoothstep(.45,.65,max(r.r,r.g)),cut_=smoothstep(.40,.44,noise(vec2(w.x*.30+3.,w.y*3.3-time*.10))+.18*noise(vec2(w.x*2.1,w.y*9.)));c*=mix(1.,cut_,light_*(1.-sunPower)*(1.-oxen*step(r.g/max(r.r,1e-4),.5)));c=mix(c,vec3(mix(1.,.0,max(sunPower,oxen))),min(1.,edge)*near_*.9);
  //OWN
  outColor=vec4(c,0.);outShape=vec4(pack(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),.013,-(viewMatrix*vec4(vP,1.)).z);outHint=vec4(8./255.,0.,.45,.02);
}`
export const water = t => t.replace(/void main\(\)\{[\s\S]*$/, () => WET9)
// #endregion

// #region ink
// The print. Every surface is asked how light it is, and the answer is black or paper. Between the two lies a clean edge. Where lines gather (spot), and on whatever matters, it frays: black strokes that follow the form run out into the paper, or white ones into the black. At some places in the deepest black there are fine scratches from above to below. Whatever is far away is one flat gray. Then come the outline, the rain, and at last the dread.
// The Heap is no hill. It is black from everywhere, however far away, and by the rule of the white night that means that it is somebody. The way up is the only thing on it that is paper: one thin line that winds up around it three times to the small light. The numbers are those of whorl.js, in meters above the sea. heap: how high the water lies above the sea, and whether there is a Heap in this world.
const g_ = v => Number.isInteger(v) ? v + '.' : String(+v.toFixed(5)), AWAY = SPIRAL.towards / 180 * Math.PI, WHOLE = 1 - SPIRAL.shrink ** SPIRAL.turns
const HEAP9 = `
float ledge_(float t){float u=(1.-pow(${g_(SPIRAL.shrink)},max(t,0.)))/${g_(WHOLE)};return t>=${g_(SPIRAL.turns)}?${g_(SPIRAL.top)}:${g_(SPIRAL.foot)}+${g_(SPIRAL.top - SPIRAL.foot)}*u*(.62+.38*u);}
float edge_(float t){return ${g_(SPIRAL.wide + 5)}*pow(${g_(SPIRAL.shrink)},max(t,0.))-5.;}
// How far a place lies outside of the Heap, in meters (below 0: it belongs to it), and how far above or below the way.
vec2 heaped(vec3 w){
  float y=w.y+heap.x,k=pow(clamp((y-${g_(SPIRAL.foot)})/${g_(.9 * (SPIRAL.top - SPIRAL.foot))},0.,1.),1.8);vec2 d=w.xz-k*vec2(${g_(Math.sin(AWAY) * SPIRAL.lean)},${g_(Math.cos(AWAY) * SPIRAL.lean)});float r=length(d),f=fract(atan(d.x,d.y)/6.2831853-${g_(SPIRAL.from / 360)}),low=ledge_(f),out_=0.,far=99.;
  if(y<low){float u=clamp((y-1.)/(low-1.),0.,1.);out_=r-mix(${g_(SPIRAL.base)},edge_(f),1.-pow(1.-u,1.22));}
  else{float t=f;for(int i=0;i<3;i++)if(ledge_(t+1.)<=y&&t+1.<=${g_(SPIRAL.turns)})t+=1.;out_=r-edge_(t);}
  for(int i=0;i<=${SPIRAL.turns};i++){float a=y-ledge_(f+float(i));if(abs(a)<abs(far))far=a;}return vec2(out_,far);}`
export const INK9 = shared => `${shared}
in vec2 xy;out vec4 o;uniform highp sampler2D colors,shapes,hints,bloom,shafts,sight;uniform vec2 size,tanHalf;uniform vec4 prints,held,beacon,beaconLow;uniform vec3 heldTint,beaconTint;uniform float nib,corners,bright;uniform vec4 heap;
//PEN
${HEAP9}
${STROKE}
const vec3 INK_=${glsl(INKS.ink)},NIGHT_=${glsl(INKS.night)},FOG_=${glsl(INKS.fog)},FAR_=${glsl(INKS.far)},NEAR_=${glsl(INKS.near)},PAPER_=${glsl(INKS.paper)},RED_=${glsl(INKS.red)},DIM_=${glsl(INKS.dim)},YELLOW_=${glsl(INKS.yellow)};
vec3 where(vec2 u,float z){return vec3((u*2.-1.)*tanHalf*z,-z);}
// Fine scratches from above to below, as in an old film. share: how much paper they let through. The less it is, the shorter they get, until none is left.
float scratched(vec2 q,float share){float u=max(1.,size.y/800.),x=q.x/(3.1*u),i=floor(x),h=hash(vec2(i,1.)),v_=noise(vec2(i*5.17+3.,q.y/(u*(50.+150.*h))+h*91.));return smoothstep(.30,.85,1.-abs(fract(x)-.5)*2.)*smoothstep(0.,.14,v_-(1.-share));}
// Screen tone: a grid of dots at an angle. It leads from one flat tone to the next.
float dotted(vec2 q,float share){float u=max(1.,size.y/800.),w=4.4*u;vec2 g=mat2(.794,.608,-.608,.794)*q/w,f=fract(g)-.5;float d=length(f),r=sqrt(clamp(share<.5?share:1.-share,0.,1.)/3.1416),e=.62/w;float on=smoothstep(r+e,r-e,d)*step(.004,r);return share<.5?on:1.-on;}
float stepped(float at,float t,vec2 q){float x=(t-at)*26.+.5;return x<=.10?0.:x>=.90?1.:dotted(q,x);}
// The six flat tones, from ink to paper.
vec3 tone_(float t,vec2 q){return mix(mix(mix(mix(mix(INK_,NIGHT_,stepped(.10,t,q)),FOG_,stepped(.27,t,q)),FAR_,stepped(.56,t,q)),NEAR_,stepped(.75,t,q)),PAPER_,stepped(.88,t,q));}
// The same for the red hour. b: how black.
vec3 blood_(float b,vec2 q){return mix(mix(RED_,DIM_,stepped(.30,b,q)),INK_,stepped(.74,b,q));}
// The lantern in the hand is drawn on the page itself, at its lower right edge: paper over ribs, two black caps, a stick. It is the light, so nothing is lighter. held: where it hangs, from the middle and in heights of the page, how far it swings, and how bright it is.
void lantern_(inout vec3 col){
  if(held.w<.01)return;float R=.098,e=.9/size.y;vec2 p=(xy-.5)*vec2(size.x/size.y,1.)-held.xy;float a=held.z;p.y-=R*1.75;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;p.y+=R*1.75;
  vec2 s=p-vec2(0.,R*1.62);float along_=clamp(dot(s,vec2(.93,-.37))/.52,0.,1.),stick=length(s-vec2(.93,-.37)*along_*.52)-.0052;col=mix(col,INK_,smoothstep(e,-e,stick-.0022));col=mix(col,PAPER_,smoothstep(e,-e,abs(stick+.0030)-.0009)*step(s.y,.0)*.8);
  float cord=max(abs(p.x)-.0012,max(R*1.14-p.y,p.y-R*1.62));col=mix(col,INK_,smoothstep(e,-e,cord-.0012));
  float y=p.y/(R*1.12),w=R*(.42+.60*sqrt(max(0.,1.-y*y*.93))),k=y*6.5+.55*(p.x/w)*(p.x/w),rib=abs(fract(k)-.5)*R*1.12/6.5;w-=.0035*(1.-smoothstep(.0,.35,abs(fract(k)-.5)*2.));float body=max(abs(p.x)-w,abs(p.y)-R*1.08);
  vec3 sheet=mix(INK_,mix(heldTint,PAPER_,oxen),smoothstep(.0,.25,held.w));sheet=mix(sheet,INK_,smoothstep(.0016+e,.0016-e*.4,R*1.12/13.-rib)*smoothstep(1.05,.35,abs(p.x)/w)*.0+smoothstep(.0011+e,.0011,abs(rib-R*1.12/13.))*smoothstep(-.35,.75,p.x/w+.25*sin(floor(k)*2.3)));
  col=mix(col,INK_,smoothstep(e,-e,body-.0040));col=mix(col,sheet,smoothstep(e,-e,body));
  float cap=min(max(abs(p.x)-R*.50,abs(p.y-R*1.10)-.0095),max(abs(p.x)-R*.50,abs(p.y+R*1.10)-.0095));col=mix(col,INK_,smoothstep(e,-e,cap));
}
// The one light that is seen from everywhere. beacon: where it is on the page, how far away, and half its height there. Whatever stands before it hides it. beaconLow: the same in the water, where it is long and broken into strokes.
void beacon_(inout vec3 col,vec2 uv,float z,float wet){
  vec2 k=vec2(size.x/size.y,1.);if(beacon.w>0.&&z>beacon.z-6.){vec2 a=(uv-beacon.xy)*k/beacon.w;float e=1./(size.y*beacon.w);col=mix(col,beaconTint,smoothstep(1.+e,1.-e,max(abs(a.x+.10*a.y)*1.30,abs(a.y))));}
  if(beaconLow.w>0.&&wet>.5){vec2 a=(uv-beaconLow.xy)*k/beaconLow.w;float n=floor(a.y*1.7+.5),b=floor(time*3.),h=hash(vec2(n,b)),e=1./(size.y*beaconLow.w);col=mix(col,beaconTint,smoothstep(e,-e,abs(a.x-.9*(hash(vec2(n,b*.5))-.5)*min(3.,abs(a.y)*.5))-(.35+.75*h))*smoothstep(e*1.7,-e*1.7,abs(fract(a.y*1.7+.5)-.5)-.36)*step(abs(a.y)/11.,h));}
}
// How red is a color, and how yellow? Both of them are flat here, so the answer is yes or no.
vec2 dyeOf(vec3 c){float r=smoothstep(.80,.95,1.-c.g/max(c.r,1e-4))*step(.01,c.r);return vec2(r,(1.-r)*smoothstep(.80,.95,1.-c.b/max(c.g,1e-4))*step(.01,c.r));}
void main(){
  // An unsteady hand: the line is drawn anew eight times in a second, and never quite where it was. And what stands upright bends a little.
  float beat=floor(time*8.),un=dread*dread;vec2 uv=xy+(vec2(noise(vec2(xy.y*9.+beat*3.1,beat)),noise(vec2(xy.x*9.-beat*1.7,beat+9.)))-.5)*vec2(.0014+.009*un,.0010+.006*un)*smoothstep(.02,.2,dread+.02);uv.x+=.024*dread*sin(xy.y*4.1+1.3*sin(time*.23))*(.5-abs(xy.x-.5));
  vec2 at_=(floor(uv*size)+.5)/size;vec4 base=textureLod(colors,at_,0.),s=textureLod(shapes,at_,0.),hint=textureLod(hints,at_,0.);          // the middle of a point, never something between two of them: half way from the night to a black hill lies another tone, and every far edge would be a row of dots
  float z=s.w,code=floor(hint.r*255.+.5),way=mod(code,16.),more=floor(code/16.);more=more>7.5?more-16.:more;float matters_=more<-7.5?.5:clamp(more/7.,0.,1.),spare=more<-7.5?0.:clamp(-more/7.,0.,1.),glow=clamp(base.a*1.4,0.,1.);bool sky=z>500.;vec3 c=max(base.rgb,0.);
  // Colors lie a little beside the black, as in a cheap print: a thin edge of them on the white paper, on one side. Black is printed last, so it is never covered.
  // That edge belongs to the thing it comes from, and is as far away as that. If it took the fog of what lies behind it, a red flower before a far mountain would be gray.
  vec2 beside_=(floor(uv*size+vec2(.9,-.7)*nib)+.5)/size;vec3 cr=max(textureLod(colors,beside_,0.).rgb,0.);vec2 dye=dyeOf(c),edge_=dyeOf(cr)*step(.5,min(c.g,c.b))*step(dye.x+dye.y,.5);float dyeZ=edge_.x+edge_.y>.5?textureLod(shapes,beside_,0.).w:z,dyeFog=0.;dye=max(dye,edge_);dye=mix(dye,vec2(0.,max(dye.x,dye.y)),gilded);float red=dye.x,yellow=dye.y*max(1.-sunPower,burning);          // in the morning every lamp is out. gilded: whoever sits in the last train sees the whole valley once more, and in one color
  float t=pow(max(c.r,max(c.g,c.b)),1./2.2);if(!sky&&z>28.){float all_=t;for(int i=0;i<4;i++){vec3 k=max(textureLod(colors,at_+vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)/size,0.).rgb,0.);all_+=pow(max(k.r,max(k.g,k.b)),1./2.2);}t=mix(t,all_*.2,smoothstep(28.,48.,z));}          // far away the four neighbors have a say, so a single white point does not go on and off while one walks
  float white=step(7.5,way)*step(way,9.5),wet=step(abs(s.z-.013),.00001);
  float white_h=step(.5,sunPower)*smoothstep(22.,66.,eye.y),line=0.,large=0.,crease=0.,outer=0.,shut=0.,fog=0.,up=0.,lit=0.,before=0.;vec3 n=vec3(0.,0.,1.),w=eye;
  vec3 dir=normalize(world*vec3((uv*2.-1.)*tanHalf,-1.));vec2 q=gl_FragCoord.xy+vec2(-atan(world[2].x,world[2].z)*size.x/tanHalf.x,asin(clamp(-world[2].y,-1.,1.))*size.y/tanHalf.y)*.5;
  if(!sky){
    n=unpack(s.xy);vec3 p=where(uv,z);w=world*p+eye;vec3 N=world*n;up=N.y;lit=dot(N,moonDir);vec3 pen=penOf(s);float thick=nib*pen.x*prints.y*(.45+1.15*noise(gl_FragCoord.xy/71.+3.))*mix(1.45,.70,smoothstep(4.,40.,z))*mix(1.,.55,white*step(.5,spare)*step(spare,.65)*smoothstep(2.,12.,z)),step_=.02+z*.012+z*z*.0011;vec2 wob=(vec2(noise(gl_FragCoord.xy/17.),noise(gl_FragCoord.xy/17.+40.))-.5)*1.3;
    for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 u=uv+(vec2(cos(a),sin(a))*thick+wob*.5)/size;vec4 k=textureLod(shapes,u,0.);before=max(before,step(k.w,z-2.-.10*z));if(k.w>z+.0001||k.z==s.z){float gap=abs(dot(n,where(u,min(k.w,400.))-p))/step_,e=smoothstep(.8,2.2,gap)*step(z,k.w);if(k.z!=s.z&&k.w<500.)e+=.8*smoothstep(-.01,.9,(k.w-z)/(z*z*.0016+.02));line+=e;large+=e*smoothstep(.02,.12,(min(k.w,400.)-z)/z);if(k.z!=s.z)outer+=e;if(k.z==s.z)crease+=smoothstep(.12,.45,1.-dot(n,unpack(k.xy)));}}
    crease*=1.-smoothstep(10.,30.,z);
    if(deeply>.5&&wet<.5&&t>.14&&z<48.){float turn=hash(gl_FragCoord.xy)*6.283,reach=.80/(z*tanHalf.y*2.);for(int i=0;i<12;i++){float r=(float(i)+.6)/12.,a=turn+float(i)*2.4;vec2 u=uv+vec2(cos(a),sin(a))*r*reach*vec2(size.y/size.x,1.);vec3 e=where(u,textureLod(shapes,u,0.).w)-p;float d2=dot(e,e);shut+=max(0.,dot(n,e)-.02-.004*z)/(d2+.03)*step(d2,1.4);}shut=1.-exp(-shut*.12);}
    fog=murk(z,.5*(w.y+eye.y));dyeFog=dyeZ==z?fog:murk(dyeZ,eye.y+.5*(w.y-eye.y)*min(1.,dyeZ/z));
  }
  // Black or paper? k: how much paper there would be if somebody drew it with great care. m: how much care this place gets.
  float k=smoothstep(mix(.30,.13,matters_),mix(mix(.60,.84,sunPower),1.02,matters_),t*(1.-.62*shut*(1.-white))*(1.-.28*dread)),near_=1.-smoothstep(14.,38.,z),land=1.-smoothstep(.001,.002,abs(s.z-.021)),spot=(1.-land)*smoothstep(.56,.76,noise(w.xz*.40+vec2(w.y*.62,w.y*.45)+s.z*41.)),m=clamp(max(matters_,.85*spot)*near_*(1.-spare),0.,1.);
  float e_=clamp(fwidth(k)*.7,.015,.22),side=smoothstep(.5-e_,.5+e_,k),share=mix(k*m,1.-(1.-k)*m,side),exact=step(13.5,way)*step(way,14.5),paper=exact>.5?smoothstep(.25,.75,t):share<=.012?0.:share>=.988?1.:way>7.5&&way<9.5?side:stroked(share,uv,hint.g);
  // Fine scratches from above to below, where a little light falls into the black: below a window, at the rim of the lantern's circle, and thin ones at the foot of a thing. They get shorter until none is left.
  float deep=smoothstep(.10,.30,t)*(1.-smoothstep(.30,.42,t))*mix(smoothstep(.40,.70,noise(w.xz*.55+w.y*.2+s.z*17.)),1.,land);deep*=(1.-side)*near_*(1.-spare)*(1.-sunPower)*(1.-wet)*(1.-exact);if(deep>.01&&!sky)paper=max(paper,scratched(q,.66*deep));
  paper=mix(paper,step(.40,max(t,glow)),max(white,step(.5,glow)));float bone=max(step(7.5,way)*step(way,8.5)*step(.40,max(t,glow)),step(.5,glow))*(1.-red);                    // eyes, teeth and paper stay bone white, even in the red hour
  // A color is a second printing: flat, and it knows neither light nor shadow. Before red paper it is black.
  vec3 sheet=mix(PAPER_,RED_,oxen*(1.-bone));sheet=mix(sheet,RED_,red*(1.-oxen));sheet=mix(sheet,YELLOW_,yellow*(1.-oxen));float dyed=max(red,yellow)*(1.-oxen);paper=mix(paper,1.,dyed);if(red>0.&&!sky)paper*=1.-red*oxen*(1.-wet);
  vec3 col=mix(INK_,sheet,paper);
  if(sky||wet>.5){float b=1.-smoothstep(.02,.60,cr.r);col=mix(sky&&sunPower>.5&&t>.78?mix(NEAR_,PAPER_,smoothstep(.84,.94,t)):tone_(t,q),blood_(b,q),sky?oxen:oxen*step(.80,1.-c.g/max(c.r,1e-4)));if(dyed>0.)col=mix(col,sheet,dyed);if(wet>.5&&oxen>.01&&c.g/max(c.r,1e-4)>.5)col=mix(col,t>.6?PAPER_:INK_,oxen);}
  if(!sky){
    // Far away there is only one tone for each thing. In the morning the ground stays white there, and whatever stands upright is one pale gray, whether light falls on it or not.
    float high_=smoothstep(22.,66.,eye.y),flatly=smoothstep(.86,.97,up)*(1.-land*smoothstep(26.,40.,w.y)*high_),white_=step(.5,sunPower),far_=white_>.5?smoothstep(.04,.30,fog):dotted(q,smoothstep(.04,.16,fog)),thing=mix(mix(side>.5?max(t,.5):0.,mix(.40,.80,dusk),fog),mix(side>.5?1.:.62,mix(.81,1.,smoothstep(.86,.97,up)),smoothstep(.28,.58,fog)),sunPower);vec3 flat_=mix(white_>.5?mix(side>.5?PAPER_:FAR_,mix(NEAR_,PAPER_,flatly),smoothstep(.28,.58,fog)):tone_(thing,q),blood_(1.-1.15*fog,q),oxen*(1.-bone*smoothstep(.75,.45,fog)));flat_=mix(flat_,sheet,max(dyed*smoothstep(.75,.45,dyeFog),bone*smoothstep(.75,.45,fog)));if(land>.5&&way>8.5&&way<9.5&&dyed<.5)col=mix(tone_(t,q),blood_(1.-smoothstep(.02,.60,cr.r),q),oxen*red);          // a puddle is a flat piece of sky
    if(wet<.5)col=mix(col,flat_,far_);
    // Low above the floor of the valley lies mist, and it is as white as the paper. Every hill stands on nothing. Whoever stands high above sees the houses and the people come out of it, and the sides of the valley are gray above and white below, like every hill.
    if(white_>.5)col=mix(col,wet>.5?mix(INK_,PAPER_,smoothstep(.30,.55,t)):PAPER_,wet>.5?1.-dyed:(1.-max(dyed,bone))*smoothstep(30.,95.,z)*(land>.5?1.-smoothstep(3.,mix(34.,76.,high_),w.y):(1.-smoothstep(3.,34.,w.y))*mix(1.,.12,high_)));
    float who_=step(14.5,way),body=who_*(1.-sunPower)*smoothstep(6.,11.,z);if(body>0.)col=mix(col,mix(mix(INK_,sheet,side),tone_(thing,q),far_),body*(1.-white));
    // On white paper things fade, and somebody never does: whatever is black far away is somebody. Nobody is ever gray. Who wears white is white from nearby, and black from so far away that one only sees that somebody is there. For everybody this happens at a distance of his own.
    float heap_=0.;if(heap.y>.5&&white_>.5&&wet<.5){vec2 h_=heaped(w);float px=z*2.*tanHalf.y/size.y,over=land>.5&&w.y+heap.x<20.?1.4:5.;heap_=step(h_.x,over);if(heap_>0.&&who_<.5){float way_=land>.5?smoothstep(-max(.36,1.9*px)-px*.6,-max(.36,1.9*px)+px*.6,h_.y)*smoothstep(max(.16,.5*px)+px*.6,max(.16,.5*px)-px*.6,h_.y):0.,pale_=land>.5?way_:side*(1.-smoothstep(60.,120.,z)),mist_=smoothstep(45.,120.,z)*(1.-smoothstep(1.5,11.,w.y));col=mix(mix(INK_,sheet,max(pale_,max(dyed,bone))),PAPER_,mist_*(1.-max(dyed,bone)));col=mix(col,PAPER_,before*(1.-smoothstep(150.,240.,z)));}else heap_=0.;}          // whoever and whatever stands before it is cut out of it with a thin white line. Land beside it is its own up to 1.4 m, but only below 20 m: higher up there is no other land, and a thing that is too small for a line there has the number of the land (planted.js, unlined)
    float morning_=who_*sunPower,air_=fog*(1.-morning_);if(morning_>0.&&z>7.)col=mix(col,t>.30&&z<26.+20.*fract(s.z)?PAPER_:INK_,morning_);

    // The outline. On paper it is black and swells like a brush. In the black it is a thin edge that the moon has cut out, only on the side where the moon stands, and it breaks off.
    float dark_=1.-smoothstep(.22,.52,dot(col,vec3(.3,.59,.11))),out_=clamp(line*.46,0.,1.)*(1.-step(8.5,way)*step(way,9.5)),in_=clamp(crease*.20,0.,1.)*mix(.35,1.,m)*(1.-exact)*(1.-land);
    float cut=smoothstep(.02,.45,lit)*clamp(large/max(line,.001),0.,1.)*(1.-exact)*(1.-land)*step(.34,noise(gl_FragCoord.xy/53.+9.))*(1.-sunPower)*(1.-.6*oxen)*(1.-smoothstep(45.,95.,z)),rim=red*oxen*(1.-exact);cut=max(cut,rim*step(.16,noise(gl_FragCoord.xy/61.+4.)));          // what is red by itself is black before red paper, and keeps a red edge on every side: gate behind gate behind gate
    in_=mix(in_,step(.16,in_),morning_);col=mix(col,INK_,max(mix(out_,smoothstep(.15,.45,out_),morning_),in_)*(1.-dark_)*(1.-smoothstep(.10,.55,air_)));float behind_=0.;if(morning_>0.&&out_>.02&&dark_>.01)for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 u=uv+vec2(cos(a),sin(a))*(1.+1.5*nib*prints.y)/size;vec4 k=textureLod(shapes,u,0.);if(k.w>z+.03+.004*z&&k.w<500.){vec3 c_=max(textureLod(colors,u,0.).rgb,0.);behind_=max(behind_,1.-smoothstep(.16,.34,pow(max(c_.r,max(c_.g,c_.b)),1./2.2)));if(heap.y>.5&&heaped(world*where(u,k.w)+eye).x<1.4)behind_=1.;}}          // what is behind him? Before white paper there is no need for a line, and it would eat every hair and every thin arm
    col=mix(col,PAPER_,smoothstep(.15,.5,out_)*dark_*max(behind_*morning_*(1.-smoothstep(40.,80.,z)),heap_*(1.-land)*(1.-smoothstep(16.,42.,z))));          // black before black: a thin white line, as somebody would leave it out who draws
    col=mix(col,mix(PAPER_,RED_,oxen),min(1.,out_*(1.+.8*rim))*dark_*cut*(1.-smoothstep(mix(.04,.20,rim),mix(.16,.75,rim),fog)));
  }
  // Whoever is somebody keeps a thin line around him in the dark, closed and clean, as if somebody had cut him out with scissors. It lies outside of him, so thin limbs stay black. In the light of the lantern it lies on white paper, and nobody sees it: there he is a thing.
  if(sunPower<.5){float r_=max(1.,1.45*size.y/800.),who_=0.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3927;vec4 k=textureLod(shapes,at_+vec2(cos(a),sin(a))*r_/size,0.);if(k.z<0.&&k.w<z-.10-.012*k.w)who_=max(who_,1.-smoothstep(38.,56.,k.w));}col=mix(col,PAPER_,who_*(1.-2.*sunPower));}
  if(!sky&&white_h>0.)col=mix(col,PAPER_,white_h*smoothstep(.15,.5,clamp(line*.46,0.,1.))*smoothstep(80.,120.,z));          // gray before gray: from high above, every ridge has a thin white line on top
  beacon_(col,uv,z,wet);
  // Rain: a few long, thin strokes with much air between them, and they come in gusts. White in the black, black before what is light, and in the red hour red and black.
  // It falls in the world and not on the glass: on four rings around the head, so that both eyes see every stroke at its own distance. It leans to the east, wherever one looks. Under a roof (dryAt: its middle and how it is turned, dryBox: half of its sides, from where to where it reaches) there is none.
  if(rain>.01){float l=dot(col,vec3(.3,.59,.11)),fall=0.,on_=sky?1e3:z/max(.2,dot(dir,-world[2]));vec3 f_=eye-headAt,d_=dir;f_.x+=.14*f_.y;d_.x+=.14*d_.y;float A=dot(d_.xz,d_.xz),B=dot(f_.xz,d_.xz),C=dot(f_.xz,f_.xz);
    for(int k=0;k<4;k++){float R=k==0?1.7:k==1?3.4:k==2?6.8:13.,s=(sqrt(max(0.,B*B-A*(C-R*R)))-B)/max(A,1e-4);if(s>on_||s>4.*R)continue;vec3 p=f_+d_*s,at=eye+dir*s;vec2 h_=at.xz-dryAt.xy;h_=abs(vec2(h_.x*dryAt.w-h_.y*dryAt.z,h_.x*dryAt.z+h_.y*dryAt.w));if(h_.x<dryBox.x&&h_.y<dryBox.y&&at.y>dryBox.z&&at.y<dryBox.w)continue;
      float g=k==0?.30:k==1?.38:k==2?.62:1.05,N=floor(6.2832*R/g),a=atan(p.x,p.z),x=(a/6.2832+.5)*N,i=mod(floor(x),N),h=hash(vec2(i,float(k)+3.)),L=k==0?1.9:k==1?2.3:k==2?2.9:4.2,y=(headAt.y+p.y+time*(k==0?8.5:9.5)*(.85+.3*h))/L+h*17.,j=floor(y),h2=hash(vec2(i*3.1+mod(j,97.),float(k)*5.+mod(j,89.)*1.3)),gust=smoothstep(.36,.64,noise(vec2(sin(a)*1.7+time*.21,cos(a)*1.7+time*.13+float(k)*5.))),px=s*2.*tanHalf.y/size.y,w_=max(k<2?.0017:.0026,.62*px);
      fall=max(fall,step(1.-rain*(k==0?.10:k==1?.16:.26)*gust,h2)*clamp((w_-abs(fract(x)-.5-.6*(hash(vec2(i,mod(j,61.)))-.5))*g)/px+.5,0.,1.)*smoothstep(0.,.35,fract(y))*smoothstep(1.,.55,fract(y))*(k==0?.8:1.));}
    bool dim_=l<mix(.40,.16,oxen);vec3 drop=dim_?mix(PAPER_,RED_,oxen):INK_;col=mix(col,drop,fall*(dim_?.85:.70));
    vec2 h_=w.xz-dryAt.xy;h_=abs(vec2(h_.x*dryAt.w-h_.y*dryAt.z,h_.x*dryAt.z+h_.y*dryAt.w));if(!sky&&wet<.5&&up>.55&&z<13.&&!(h_.x<dryBox.x&&h_.y<dryBox.y)){vec2 g=w.xz/.62,i=floor(g);float h=hash(i),every=.5+.8*h,n_=floor(time/every+h*7.),age=fract(time/every+h*7.);vec2 a=(fract(g)-.5-.5*(vec2(hash(i+n_*1.3),hash(i-n_*2.1+5.))-.5))*.62;float r=length(a*vec2(1.,1.5));col=mix(col,drop,step(1.-.16*rain,hash(i+n_*.7+2.))*(1.-age)*smoothstep(.006+.0016*z,.0015,abs(r-.12*age))*.9);}
  }
  lantern_(col);
  // Dread: strokes run from the border to the middle, each with a thin tip. Never on white paper: they lie on the glass, and in the glasses they would stick to the eyes.
  if(dread>.02&&sunPower<.5){vec2 a=(xy-vec2(.5,.52))*vec2(size.x/size.y,1.);float r=length(a)*1.06,th=atan(a.y,a.x)/6.2832+.5,black=0.;for(int k=0;k<3;k++){float N=k==0?420.:k==1?263.:149.,x=th*N+float(k)*.31+.25*noise(vec2(th*40.,beat*.5)),i=floor(x),h=hash(vec2(i,float(k)*9.+floor(time*3.)*step(.55,dread))),r0=mix(1.22,.40+.10*float(k),dread)+.42*h*(1.-.35*dread);black=max(black,smoothstep(0.,.10,(r-r0)*1.15-abs(fract(x)-.5)*.42));}float l=dot(col,vec3(.3,.59,.11)),x=th*233.+.4*noise(vec2(th*31.,beat*.5)),i=floor(x),h=hash(vec2(i,floor(time*3.)*step(.4,dread)+4.)),r0=mix(1.15,.46,dread)+.50*h,pale=step(.55,h)*smoothstep(0.,.02,(r-r0)*.10-max(0.,abs(fract(x)-.5)-.02))*(1.-smoothstep(.12,.34,l))*smoothstep(.18,.5,dread);col=mix(col,INK_,black);col=mix(col,mix(PAPER_,RED_,oxen),pale*.9);col=mix(col,INK_,smoothstep(1.45-.62*dread,1.85-.70*dread,r));}          // where the picture is black, the strokes are white
  o=vec4(col,clamp(line*.4,0.,1.));
}`
// The sheet: pure white, and an ink that is equally black everywhere. No fibers, no stains and no darker corners: they would lie on the glass and not in the world.
const SHEET9 = `vec3 c=smoothed(p);c=mix(vec3(lum(c)),c,turned.y);o=vec4(c,1.);`
export const sheet = handmade('Ninety-Nine', { pen: 'return vec3(1.15,1.,0.);', body: SHEET9, gap: 3.3 })
// #endregion

// #region districts
// How each district is printed: which color it has, if any, and what lies on its ground. Nobody else has to know it. A thing that shall be red although its district is not says so with a color of its own.
const PRINTED = {
  landing: ['Yellow', 'wetland'], terraces: ['Yellow', 'wetland'], yard: ['Yellow', 'wetland'], hollow: ['Red', 'tufts'], moor: ['Red', 'wetland'], sands: ['Red', 'pebbles'], fen: ['', 'wetland'], forest: ['', 'skin'], throat: ['', 'pebbles'], spire: ['', 'wetland'],
}
export const printOf = key => { const [color, soil] = PRINTED[key] ?? ['', 'wetland'], palette = ('Ninety-Nine ' + color).trim(); return { palette, night: palette, ground: { soil, patch: null, rock: 'bank' } } }
// #endregion

// #region look
// The marks that a card has to know in this valley. Whoever wears another one (bark, stone, skin, metal) has his plain color: all that these do is to change its shade here and there, and a page of ink has no shades.
const WORN9 = ['plain', 'hair', 'eyes', 'blisters', 'folds', 'lit', 'sign'].map(k => MARKS[k])
const POINT = new T.Vector3(), [LIT, WHITE] = [INKS.yellow, INKS.paper].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255))
// The state of a night. oxen: a number, or a lambda of the hour. dread and rain: the same. moon: where it stands, in degrees from north to the right, and how high. night: how dark it is between the hours. beacon: a lambda that gives the place of the one light that is seen from everywhere, as [x, y, z]. heap: how high the water lies above the sea, in the one world in which the Heap stands (whorl.js). hand: false leaves out the lantern on the page. Everything that a world tells us lies in world.now.dark (dark.js), and what is not there has a usual value here.
export const oxenAt = hour => soft(2.96, 3.06, hour) * (1 - soft(4.9, 5.02, hour))
export const duskAt = hour => soft(13.3, 14, hour) * (1 - soft(15.2, 16.4, hour))
export const rainAt = hour => hour > 10.2 && hour < 13.9 ? 0 : hour > 5 && hour < 10.2 ? .75 * (1 - soft(8.4, 10.2, hour)) : hour > 14 ? soft(14, 15.4, hour) : 1
export const ninetynine = asks('ninetynine', { seed: 1, dark: null, moon: [-28, 17], reach: 5, rain: null, oxen: null, dread: null, pillars: null, ways: null, beacon: null, heap: null, hand: true }, given => {
  const base = gloom({ seed: given.seed, dark: given.dark, ways: given.ways }), u = base.uniforms, hills = new Hills({ seed: given.seed }, u), [a, b] = given.moon.map(v => v * Math.PI / 180); base.vault.leave()
  Object.assign(u, { echo: uni(new T.Vector4(0, -99, 0, 0)), oxen: uni(0), dread: uni(0), rain: uni(1), dusk: uni(0), burning: uni(1), gilded: uni(0), headAt: uni(new T.Vector3()), heap: uni(new T.Vector4()), dryAt: uni(new T.Vector4(0, 0, 0, 1)), dryBox: uni(new T.Vector4()), held: uni(new T.Vector4(0, -9, 0, 0)), heldTint: uni(new T.Vector3()), beacon: uni(new T.Vector4()), beaconLow: uni(new T.Vector4()), beaconTint: uni(new T.Vector3()), moonDir: uni(new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b))) })
  const own = Object.create(Object.getPrototypeOf(base), Object.getOwnPropertyDescriptors(base)), quiet = { tend() {}, news() {}, dispose() { base.gleam.dispose() }, work: [], near: base.gleam.near, far: base.gleam.far }
  return Object.defineProperties(own, Object.getOwnPropertyDescriptors({
    flat: true, shared, surface: skin, water, ink: INK9, press: sheet, vault: hills, gleam: quiet, name: base.name + ' of paper', worn: { parts: WORN9, casts: WORN9 },
    to(seed) { hills.to(seed); return this },
    tell(stage) {
      base.tell.call(own, stage); const { time } = stage, { dark } = own, told = resolve(stage.settings.hour, { t: time, walked: 0, p: {} }), hour = Number.isFinite(told) ? (told % 24 + 24) % 24 : dark?.hour ?? null, pick = (mine, theirs, usual) => typeof mine === 'function' ? mine(hour) : mine ?? theirs ?? usual
      u.oxen.value = pick(given.oxen, dark?.oxen, hour === null ? 0 : oxenAt(hour)); u.dread.value = hold(pick(given.dread, dark?.dread, 0)); u.rain.value = hold(pick(given.rain, dark?.rain, hour === null ? 1 : rainAt(hour))) * (1 - hold(dark?.clear ?? 0));          // clear: 1 where it does not rain at all, however hard it rains everywhere else (combed.js)
      u.dusk.value = hour === null ? 0 : duskAt(hour); u.torchDir.value.w = CONE; u.gilded.value = hold(dark?.gilded ?? 0); u.oxen.value *= 1 - u.gilded.value
      // Where the head is: between both eyes. And the roof under which somebody has said that it is dry: dark.dry = { at: [x, z], turn, half: [w, d], y: [from, to] }.
      { const { x, y, z } = stage.camera.position, from = stage.seen?.gaze?.from ?? stage.seen?.from ?? [x, y, z], { at = [0, 0], turn = 0, half = [0, 0], y: span = [0, 0] } = dark?.dry ?? {}; u.headAt.value.set(...from); u.dryAt.value.set(...at, Math.sin(turn), Math.cos(turn)); u.dryBox.value.set(...half, ...span) }
      u.heap.value.set(given.heap ?? 0, given.heap === null ? 0 : 1, 0, 0)
      // Whoever stands behind lit paper is a moment behind. After seven seconds in which one has not moved he bends his head, slowly.
      if (!stage.second) { const at = stage.camera.position, e = u.echo.value, wall = performance.now() / 1000, dt = Math.min(.5, wall - (own.echoed ?? wall)); own.echoed = wall; const far = Math.hypot(at.x - e.x, at.z - e.z); if (far > 14) e.set(at.x, at.y - 1.05, at.z, 0); const k = 1 - Math.exp(-1.5 * dt), went = far * k; e.x += (at.x - e.x) * k; e.y += (at.y - 1.05 - e.y) * k;          // the floor of a house lies half a meter above the lane
        e.z += (at.z - e.z) * k; own.stood = went > .02 * dt + .0004 ? 0 : (own.stood ?? 0) + dt; e.w += ((own.stood > 7 ? .62 : 0) - e.w) * (1 - Math.exp(-(own.stood > 7 ? .35 : 5) * dt)) }
      // A second picture of the same scene (a panel, a mirror, something for the album) is taken without a hand in it, and nobody is afraid in it.
      const { second } = stage; if (second) u.dread.value = 0
      // The one light that is seen from everywhere. From the fields it would be smaller than a point, so it is drawn on the page as well, as large as a grain of rice, and once more in the water, as far below the water as it is above it. Where things are red, it is white.
      { const at = given.beacon?.(), c = stage.camera, half = Math.tan(c.fov * Math.PI / 360), on = hour === null ? 1 : 1 - soft(8.5, 9.5, hour) * (1 - soft(13.4, 14, hour)), list = stage.settings.regions?.list, here = list?.[stage.regionAt(c.position.x, c.position.z)]?.palette, level = stage.settings.water
        const put = (v, y) => { v.w = 0; if (!at || !on || y === null) return; const p = POINT.set(at[0], y, at[2]).applyMatrix4(c.matrixWorldInverse), far = -p.z; if (far < 30) return; const size = .0085 * soft(30, 60, far) * (1 + .07 * Math.sin(time * 7.1) * Math.sin(time * 2.3)); v.set(.5 + .5 * p.x / (far * half * c.aspect), .5 + .5 * p.y / (far * half), far, .25 / (2 * far * half) > size ? 0 : size) }
        put(u.beacon.value, at?.[1]); put(u.beaconLow.value, at && Number.isFinite(level) ? 2 * level - at[1] : null); const k = here === 'Ninety-Nine Red' ? 1 : u.oxen.value; u.beaconTint.value.set(...LIT.map((v, i) => v + (WHITE[i] - v) * k)) }
      // In the morning the lantern is out.
      const day = hour === null ? 0 : soft(8.6, 9.6, hour) * (1 - soft(13.5, 14.1, hour)); u.torch.value.w *= 1 - day; u.burning.value = 1 - day
      // The lantern on the page. It comes up from below when it is lit, swings a little with the steps, and wears the color of the district in which one stands.
      { const { lamp } = dark ?? {}, light = lamp && given.hand && !second ? hold(lamp.power ?? (lamp.on ? 1 : 0)) * (1 - day) * (1 - u.gilded.value) : 0, wide = stage.camera.aspect, [x, y, z] = lamp?.at ?? [0, 0, 0], swing = dark?.still ? 0 : .030 * Math.sin(time * 1.3) + .016 * Math.sin(time * 2.9) + .10 * hold(.2 * Math.sin(1.9 * (x + z)), -.3, .3); u.held.value.set(.5 * wide - .165, -.425 - .34 * (1 - soft(0, .6, light)) + .004 * Math.sin(time * 2.1), swing, light); const at = stage.camera.position, list = stage.palettes ?? [stage.palette], c = color('light', list[Math.min(stage.settings.regions ? stage.regionAt(at.x, at.z) : 0, list.length - 1)]); u.heldTint.value.set(...c.map(v => v ** (1 / 2.2))); void y }
      // The lantern hangs on a stick and sways, and its flame is never quite still.
      if (dark?.lamp && u.torch.value.w > 0) { const t = u.torch.value; t.x += .05 * Math.sin(time * 1.9) + .02 * Math.sin(time * 4.3); t.y += .02 * Math.sin(time * 3.8); t.z += .05 * Math.cos(time * 1.6); t.w *= 1 + .05 * Math.sin(time * 7.1) * Math.sin(time * 2.3); u.torchReach.value = Math.min(dark.lamp.reach ?? 99, given.reach) }
    },
  }))
})
// #endregion
