// The dark look: ink on black. Everything that was built has no color. In the dark it is drawn with white scratches on black, and when the great lamp passes, with black lines on white.
// Only what lives keeps its color, and it glows. This module changes the programs of a stage: surfaces, air, sky, water, the lines and the paper.
//   show(part, place('Understorey').gloom(gloom({ seed: 7 })))
// The sky is no sky. It is a hall that nobody has ever measured (vault.js).
import { asks } from './core.js'
import { handmade, STROKE } from './press.js'
import { DARK, darkness, passing, felt, BEAT, CLOSES, CONE, REACH } from './dark.js'
import { Vault, WALLS, BARRED, hallFor } from './vault.js'
import { Gleam, GLEAM } from './gleam.js'
import * as T from '../vendor/three.module.min.js'
import { STEEL } from './steel.js'
import { SIGN } from './stencil.js'
import { grainsOf, quick } from './charted.js'
import { MARKS } from './press.js'

export { DARK, darkness, passing, handLight, beat, HEART, PASSING, mood, moodOf } from './dark.js'
export { hallFor }

const uni = value => ({ value })

// #region shared
// What all programs know: the hand lamp, the great lamp, the mist of the hall, and how to draw a line that is as sharp as a pixel allows.
const SHARED = `
uniform vec4 torch,torchDir,hall,great,hush,struck;uniform float torchReach,torchMapped,torchRed,deeply,pupil;uniform vec3 lampTint[12];
${BEAT}
float lum3(vec3 c){return dot(c,vec3(.3,.59,.11));}float most3(vec3 c){return max(c.r,max(c.g,c.b));}
// In the dark, the only light that comes from somewhere comes through the northern gate. So a block has a paler side and a black one, and whoever looks north sees shapes against the light. It gives nobody a shadow.
// What is left of the color of a light on something that has been built? An amber lamp would make gray stone brown, so there nothing is left of it. The light of what grows keeps its color: beside a mushroom, stone is green for some meters.
vec3 thrown_(vec3 c){float m=most3(c)+1e-5;return mix(vec3(lum3(c)),c,.86*(1.-clamp((c.g-c.b)/m*5.,0.,1.)*step(c.g,c.r)));}
float north_(vec3 n){return mix(1.,.55+.85*smoothstep(-.35,1.,dot(n,vec3(.16,.12,-.98))),(1.-n.y*n.y)*(1.-sunPower));}
// How much mist lies between the eye and something that is d meters away? y: how high it lies on average. Up to fourteen meters there is none.
// When the great lamp passes, the light lies on the mist itself, so there is some of it after a few meters, and trunk behind trunk becomes paler.
// The eye should see equal steps: a pillar near by is black, the next one a little less, and only the walls are pale. So the curve is worked out for the eye, and the power at the end turns it into light.
float murk(float d,float y){float a=.95*pow(1.-exp(-(.6+.4*mist)*(1.-.62*sunPower)*max(0.,d-14.)/230.*(.6+.4*exp(-max(y,0.)*.012))),2.2);return a+(1.-a)*sunPower*.17*(1.-exp(-max(0.,d-9.)/85.));}
// Its color. In the dark it is a little lighter than the things in it, so that they stand before it as shapes. It is not the same everywhere: some light comes in through the two gates from the halls behind them, more in the north than in the south, and in between there are paler and darker places. When the great lamp passes, it is nearly white.
vec3 skyColor(vec3 d){
  float up=d.y,s=max(0.,dot(d,sunDir)),v=.012+.074*exp(-pow((up-.05)*2.1,2.))*(.42+1.16*smoothstep(.22,.78,noise(d.xz*2.3+vec2(up*1.7,7.))))+.095*exp(-pow(d.x*2.6,2.)-pow((up-.12)*2.8,2.))*(d.z<0.?1.:.5);
  v+=sunPower*(.26+.20*smoothstep(-.2,.8,up)+.40*pow(s,7.)+.9*pow(s,80.))+.16*hall.w*pow(s,60.);                     // hall.w: the great lamp is near
  return v*vec3(.93,1.,1.05);
}`
const AIR = `float usualAir(vec3 p){return murk(length(p-eye),.5*(p.y+eye.y));}`
const HAZE = `vec3 usualHaze(vec3 p,float a){return skyColor(normalize(p-eye));}`
// Noise comes from a picture (charted.js, quick). A compiler puts the usual noise in at every place where somebody asks for it, a hundred times and more.
export const shared = t => quick(t).replace(/float fbm\(vec2 p\)\{[^\n]*?\}/, () => 'float fbm(vec2 p){return .58*noise(p)+.28*noise(p*2.1+7.)+.14*noise(p*4.3+3.);}')          // three layers of noise and not four: nobody sees the finest one, and the land asks for them more often than for anything else
  .replace(/vec3 skyColor\(vec3 d\)\{[\s\S]*?\n\}/, () => SHARED)
  .replace(/float usualAir\(vec3 p\)\{[\s\S]*?\n\}/, () => AIR).replace(/vec3 usualHaze\(vec3 p,float a\)\{[\s\S]*?\n\}/, () => HAZE)
// #endregion

// #region surface
// A surface in the dark: how light it is, without any color, then the great lamp, the hand lamp, and the small lights of whatever lives nearby. These have color, and so has what glows.
const LIGHT = `
  // The hand lamp comes first, because whatever is alive closes in its light. Then it is a drawing in ink, like everything else.
  // Behind a red glass it is red, and nobody closes (gifts.js).
  vec3 tl_=torch.xyz-vP,ray_=mix(vec3(1.),vec3(1.30,.13,.08),torchRed);float tr_=max(length(tl_),.05),beam_=0.,hand_=0.;
  if(torch.w>.001&&tr_<torchReach){
    tl_/=tr_;float cone_=smoothstep(torchDir.w,mix(torchDir.w,1.,.60),dot(-tl_,torchDir.xyz)),fall_=pow(1.-tr_/torchReach,1.4)*(1.5/(1.+.035*tr_*tr_)+.30),wrap_=.16+.84*max(0.,dot(n,tl_)),open_=torchMapped>.5&&cone_>.004?unhidden(vP,n,tl_,tr_):1.;
    beam_=torch.w*cone_*fall_*open_;hand_=torch.w*fall_*wrap_*(2.1*cone_*open_+.16*exp(-.45*tr_));
  }
  float luck_=fract(vData.x*7.31),shut_=smoothstep(.03,.30,beam_)*(1.-torchRed),day_=great.w*smoothstep(${CLOSES.none.toFixed(1)},${CLOSES.all.toFixed(1)},abs(vP.z-great.z)+70.*(luck_-.5));
  float own_=glow;glow=felt(glow,mood_,vP,shut_,day_);
  if(struck.w>.001&&(mood_<6.5||mood_>8.5))glow=min(1.4,glow+1.2*own_*struck.w*(1.-shut_)*(1.-smoothstep(.4,3.4,abs(distance(vP.xz,struck.xy)-struck.z))));          // the ring of a tone goes by, and whatever lives answers
  float alive=clamp(glow*1.7,0.,1.);{float a=lum3(tint),b=lum3(shade);tint=mix(vec3(a),tint,alive);shade=mix(vec3(b),shade,alive);}
  float facing=dot(n,sunDir)+.10*(grain-.5),sky=.5+.5*n.y,sun=sunPower>.002?sunlit(vP,n)*barred(vP+n*.5):0.,lit=smoothstep(.0,.10,facing)*sun;
  if((look==6.||look==1.||look==17.||look==18.||look==19.)&&glow<.3){float to_=distance(eye,vP);if(to_<4.6){vec3 up_=normalize(vN);float side_=step(abs(up_.y),.6);vec2 w=close_(look==19.?vRaw:side_>.5?vec2(abs(up_.x)>abs(up_.z)?vP.z:vP.x,vP.y):vP.xz,-(viewMatrix*vec4(vP,1.)).z*perPixel/max(.15,abs(dot(n,v))),side_,to_);scratch_=max(scratch_,w.x);w.x=(1.-.55*w.y)*(1.-.94*w.x);tint*=w.x;shade*=w.x;}}
  vec3 c=mix(shade,tint,.45+.4*sky)*(.050+.055*sky)*(1.+5.*sunPower)*north_(n)*mix(mix(.34,1.18,smoothstep(.34,.62,noise(vP.xz*.043+vP.y*.021+3.7))),1.,sunPower);          // the light of the hall does not get everywhere: there are places as large as a house where it is really dark
  c+=tint*(1.95*lit+hand_*ray_);c+=vec3(.040)*scratch_*(1.-smoothstep(.010,.10,lum3(c)));
  if(look==7.||look==9.){float w=fract(dot(n,v)*1.9+.9*fbm(q*.9)+vData.x*1.3+(look==9.?time*.05:0.))*4.;vec3 o=w<1.?mix(c_mint,c_petal,w):w<2.?mix(c_petal,c_light,w-1.):w<3.?mix(c_light,c_flower,w-2.):mix(c_flower,c_mint,w-3.);float edge=pow(1.-max(0.,dot(n,v)),1.6);c=mix(c,o*(.10+.5*edge),.35+.5*edge);}
  if(river+bank>0.){vec2 g=vP.xz;float a=noise(g*3.+vec2(time*.5,-time*.7)),b=noise(g*9.-vec2(time*1.1,time*.6)),fast=smoothstep(.02,.22,1.-normalize(vN).y);vec3 w=skyColor(reflect(-v,normalize(mix(n,vec3(0.,1.,0.),.8))))*.8;w+=.30*(fast*step(.56,a*.62+b*.46)+.5*(1.-fast)*step(.80,noise(vec2(g.x*2.2+time*.12,g.y*11.+time*.25))));c=mix(c,w,river);c=mix(c,vec3(.16),.5*bank*step(.40,a+.2*b));}
  float rim=pow(1.-max(0.,dot(n,v)),3.);if(rim>.02)c+=rim*skyColor(vec3(v.x,.1,v.z))*.35;`
// What a lamp in somebody's hand reaches, and what the living make of all this light. The map of its shadows is drawn from where the lamp is (stage.js, castLamp), so everything farther away than the nearest thing on it lies in the dark.
const FELT = `
uniform highp sampler2D torchMap;uniform mat4 torchView;
float unhidden(vec3 p,vec3 n,vec3 to,float d){
  p+=n*(.012+.0048*d)+to*(.015+.0022*d);vec4 h=torchView*vec4(p,1.);vec3 q=h.xyz/h.w*.5+.5;if(h.w<=0.||max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;
  float sum=0.,a=hash(gl_FragCoord.xy)*6.283;for(int i=0;i<5;i++){float r=.0019*sqrt((float(i)+.5)/5.),b=a+float(i)*2.4;sum+=step(q.z,textureLod(torchMap,q.xy+r*vec2(cos(b),sin(b)),0.).r);}return sum/5.;
}
// How much of its glow is left? The moods stand in dark.js. What blinks, breathes or is shy has done so before it comes here (alive.js), so only three of them are left.
float felt(float glow,float mood,vec3 p,float shut,float day){
  if(glow<=.001)return glow;
  if(mood<6.5)return glow*(1.-shut)*(1.-.85*day);
  if(mood<7.5)return glow*mix(.08,1.,max(day,shut));
  if(mood<8.5)return glow;
  return glow*(.05+1.1*pulse_(p.xz))*(1.-.7*shut)*(1.-.8*day);
}
`
const LAMPS = `vec3 lampSum=vec3(0.);
  float reach_=7.*(1.+.55*smoothstep(0.,.45,pupil));
  for(int i=0;i<12;i++){vec3 d=lamps[i].xyz-vP;float r=length(d);if(lamps[i].w<=0.||r>reach_)continue;lampSum+=thrown_(lampTint[i])*lamps[i].w*pow(1.-r/reach_,2.4)*(.30+.70*smoothstep(-.1,.5,dot(n,d/max(r,.01))));}          // each light by itself: amber and green together would leave yellow stone
  {vec3 g=gleam(vP+n*.40)*(.8+.75*smoothstep(0.,.45,pupil))*(1.-.9*shut_)*(1.-.85*day_);lampSum+=.78*thrown_(g)/(1.+.9*most3(g))*(1.-.5*smoothstep(16.,44.,distance(eye,vP)));}lampSum*=(1.-.8*shut_)/(1.+.45*most3(lampSum));          // where many of them stand close together it does not become white, and never lighter than the light itself (its strongest color counts: violet has nearly no lightness, and a hundred violet caps would make a wall pink), and in the beam of the hand lamp they hardly count. Far away the pools of many small lights melt into one, so there they are weaker: what stands there is a shape before bright air
  vec3 lamps_=lampSum,mine_=vec3(0.);
  c+=(vec3(lum3(tint))*1.5+.02)*lampSum*(1.-.8*sunPower);
  //OWN`
export const surface = t => t
  .replace(/void main\(\)\{\n  if\(abs\(mirror/, m => WALLS + SIGN + BUILT + STEEL + FELT + BARRED + GLEAM + m)
  .replace('glow=vData.z;vAt=vRaw;', 'glow=vData.z,mood_=floor(glow*.125+.001);glow-=8.*mood_;vAt=vRaw;')
  .replace('look!=6.&&vRaw.y>5.', 'look!=6.&&look<18.5&&vRaw.y>5.')          // steel has meters there, and no torn edges
  .replace("else if(look==16.){", 'else if(look==20.){if(unpainted(vAt,vData.y,aged,vP.xy+vP.z*vec2(.7,.3)))discard;}\n  else if(look==19.){steel(n,v,tint,shade,glow);}\n  else if(look==17.){walled(n,v,tint,shade,glow);}\n  else if(look==18.){plated(n,v,tint,shade,glow);}\n  else if(look==16.){')
  .replace(/\/\/ #region light\n[\s\S]*?\/\/ #endregion\n/, () => `// #region light\n${LIGHT}\n  // #endregion\n`)          // the land looks for this line (charted.js)
  .replace(/float dark=1\.-\.72\*smoothstep[\s\S]*?\/\/OWN/, () => LAMPS)
  .replace('outColor=vec4(air(c,vP),glow*(1.-airAmount(vP)));', 'float far_a=airAmount(vP)*(1.-.72*alive);if(far_a>.002)c=mix(c,usualHaze(vP,far_a),far_a);outColor=vec4(c,glow*(1.-far_a));')
  .replace('lamp*=mix(1.,.80,', 'if(glow>.002)lamp*=(.60+.40*smoothstep(.05,.95,max(0.,dot(n,v))))*mix(.62,1.12,smoothstep(.28,.72,fbm(vec2(vP.x+vP.z*.7,vP.y+vP.z*.4)*.42+vData.x*9.)));lamp*=mix(1.,.80,')          // whatever is large and glows is brighter here and darker there, and darker at its edges, as if the light came from inside
  .replace('if(!runs_)round_=ruled(u,fu,w,fw);if(runs_||way==5.)', 'bool drawn_=mirror<.5&&wide<74.*perPixel;if(drawn_&&!runs_)round_=ruled(u,fu,w,fw);if(drawn_&&(runs_||way==5.))')          // nobody hatches in the mirror, or far away (INK), so nobody has to work out where the strokes would lie
  .replace('steep>.5?3.:9.;', '3.;')
  .replace(/if\(look==6\.\)\{(\s*\/\/ land has layers)/, (_, more) => `if(max(scratch_,smooth_)>.45)way=tone=8.;                              // a line that is part of a drawing is no place for strokes\n  if(look==6.||look>16.5){${more}`)
// Marks for whatever has been built: 'wall' and 'floor'. They are measured in the world, so that one block goes on where the other one ends.
const BUILT = `
float smooth_=0.;                                           // 1: here nobody hatches, as on calm water
float scratch_=0.;                                          // how much of a line there is. In the light it is black, and in the dark somebody has scratched it into the black (white lines on black, black lines on white)
// From four meters inwards the drawing goes on, in real sizes: the joints of boards, the holes of their ties, water that has run down, stains, pores, scratches, and strokes with a wide pen. So nobody ever stands before an empty sheet. q: meters along the wall and up, or over the floor. px: how much of it one pixel shows. side: 1 for a wall. Gives how much of a line there is, and how much darker the tone is.
vec2 close_(vec2 q,float px,float side,float far_){
  float in_=smoothstep(4.6,2.6,far_);vec2 b=side>.5?vec2(1.80,.90):vec2(2.40,1.20),g=q;float row=floor(g.y/b.y);g.x+=b.x*hash(vec2(row,3.));vec2 c=vec2(floor(g.x/b.x),row),f=(fract(g/b)-.5)*b,e=b*.5-abs(f);
  float n_=noise(q*2.3+c*3.1),seam=.85*line_(min(e.x,e.y)+.004*n_,.0035,px)*step(.16,n_),dim=.12*step(.5,hash(c+5.)),r=length(abs(f)-b*vec2(.33,.27));seam=max(seam,max(smoothstep(.014+px,.014,r),.6*line_(abs(r-.026),.002,px)));
  if(side>.5){float u=q.x/.055,k=floor(u),down=b.y*.5-f.y,long_=b.y*(.2+.8*hash(vec2(k,row+31.))),d=abs(fract(u)-.5+.25*(noise(vec2(q.y*7.,k))-.5))*.055;dim+=.5*step(.78,hash(vec2(k,row+17.)))*smoothstep(.017,.010,d)*(1.-smoothstep(.5*long_,long_,down));}
  float s=fbm(q*1.5+17.);dim+=.30*step(.60,s)+.18*step(.66,s);
  vec2 i=floor(q/.045);float w=.0012+.0035*hash(i+9.);seam=max(seam,.9*step(.74,hash(i+.5))*smoothstep(w+px,w,length(fract(q/.045)-.5-.6*(vec2(hash(i+3.),hash(i+7.))-.5))*.045)*smoothstep(3.2,1.6,far_));
  i=floor(q/.46);float a=6.283*hash(i+11.);vec2 p=(fract(q/.46)-.5)*.46,y=vec2(cos(a),sin(a));float u=dot(p,y);seam=max(seam,step(.52,hash(i+13.))*line_(abs(dot(p,vec2(-y.y,y.x))+.006*sin(u*11.)),.0012,px)*smoothstep(.22,.14,abs(u)));
  float z=dot(q,vec2(.57,.82))/.017,k=floor(z);u=dot(q,vec2(-.82,.57));seam=max(seam,.62*smoothstep(.50,.60,noise(q*.85+3.))*line_(abs(fract(z)-.5+.22*(noise(vec2(u*5.,k))-.5))*.017,.0016,px)*step(.30,noise(vec2(u*2.7,k*1.7))));
  return vec2(seam,min(dim,.75))*in_;
}
void plated(inout vec3 n,vec3 v,inout vec3 tint,inout vec3 shade,inout float glow);
void walled(inout vec3 n,vec3 v,inout vec3 tint,inout vec3 shade,inout float glow){
  float side=step(abs(n.y),.6),wide=-(viewMatrix*vec4(vP,1.)).z*perPixel;
  if(side>.5){
    vec3 a=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);vec2 q_=vec2(dot(vP,a),vP.y);vec3 d_=vec3(dot(-v,a),-v.y,max(.02,dot(v,n)));
    vec4 w=wall(q_,d_,floor(vData.x*97.),vec2(wide*length(vec2(d_.x,d_.z))/d_.z,wide*length(vec2(d_.y,d_.z))/d_.z),-1.);
    float t=w.x*lum3(tint)*2.2;scratch_=w.y;tint=vec3(mix(t,.02,w.y*.9));shade=tint*.5;if(w.z>.02){glow=max(glow,w.z);tint=mix(vec3(.75,.85,.9),c_light*1.2,w.w);vec3 q=tint;shade=q;}
  }else plated(n,v,tint,shade,glow);
}
// A floor of plates, gratings, and channels for whatever flows below.
void plated(inout vec3 n,vec3 v,inout vec3 tint,inout vec3 shade,inout float glow){
    float wide=-(viewMatrix*vec4(vP,1.)).z*perPixel;vec2 g=vP.xz,b=vec2(4.8,3.2),c=floor(g/b+vec2(.5*mod(floor(g.y/b.y),2.),0.)),f=(fract(g/b+vec2(.5*mod(floor(g.y/b.y),2.),0.))-.5)*b,e=b*.5-abs(f);float p=wide/max(.12,abs(dot(n,v))),h=hash(c+3.),t=lum3(tint)*(.75+.5*hash(c+9.));
    float seam=line_(min(e.x,e.y),.035,p);
    if(h<.16&&min(e.x,e.y)>.28){float u=abs(fract(f.x/.11)-.5)*.11,see=seenAt(.11,p);t*=mix(.45,mix(.10,1.1,step(u,.022)),see);seam=max(seam,.8*line_(abs(min(e.x,e.y)-.30),.03,p));}
    else if(h<.34){vec2 u=abs(fract(f/vec2(.30,.30)+.5*vec2(mod(floor(f.y/.30),2.),0.))-.5)*.30;float see=seenAt(.30,p);t*=1.+.35*see*step(u.x*2.4+u.y,.07);}
    else if(h>.90){vec2 u=abs(f)-vec2(1.1,.7);seam=max(seam,line_(abs(max(u.x,u.y)),.03,p));seam=max(seam,line_(abs(length(f-vec2(.8,0.))-.09),.02,p));}
    float crack=abs(noise(g*.9+20.)-.5);seam=max(seam,.8*step(.62,noise(g*.17+3.))*line_(crack*.6,.010,p));t*=.72+.5*fbm(g*.45);t*=1.-.35*step(.63,fbm(g*1.3+8.));
    scratch_=seam;tint=vec3(mix(t,t*.08,seam));shade=tint*.5;
}
`
// #endregion

// #region water
// Black water. It is calm, so it shows the whole hall a second time, but at most half as bright: black is what one should see. A lamp above it is a column in it. Where somebody has touched it, a circle runs outwards (dark.js, ring), and here and there a drop falls from the ceiling. Whatever glows below its surface comes through as soft light.
const RINGS = 8
const WET = `
uniform vec4 rings[${RINGS}];uniform float perPixel;
// A circle: which way the water leans there, and how much of its edge one sees. d: from its middle, age: in seconds.
vec3 circle_(vec2 d,float age,float strength,float px){float l=max(length(d),.02),r=.25+1.15*age,q=l-r,s=strength*exp(-.62*age)*smoothstep(0.,.12,age);if(abs(q)>1.2||s<.01)return vec3(0.);float w=sin(q*15.)*exp(-q*q*7.);return vec3(d/l*w*s,s*exp(-pow(q/max(.030,px),2.))+.4*s*exp(-pow((q+.21)/max(.020,px),2.)));}
// A lamp above black water: short strokes, one below the other, from where the lamp mirrors itself towards whoever looks at it. Close to it they are long and near to each other, farther on thinner and farther apart, and they sway a little. So every point looks along the column whether something glows there. A wall that a lamp shines on is no lamp, it leaves only a trace. up: how steeply one looks at the water.
vec3 column_(vec2 uv,float up){
  float row=log2(max(up,.004))*15.-time*.12,i=floor(row),f=abs(fract(row)-.5)*2.,luck=hash(vec2(i,7.)),sway=noise(vec2(i*1.7,time*.45))-.5,long_=clamp(.62*up,.016,.20);vec3 best=vec3(0.);
  for(int k=0;k<7;k++){float s=(float(k)+.8*luck)/7.;vec4 q=textureLod(reflection,clamp(uv+vec2(sway*(.0015+.013*s)+(k%2==0?.0035:-.0035)*s*up*2.,-long_*s),.002,.998),0.);float bright=smoothstep(.20,.55,lum3(q.rgb))*mix(.14,1.,smoothstep(.08,.36,q.a)),wide=mix(.98,.24,s);best=max(best,q.rgb*bright*(1.-.85*s)*smoothstep(wide,wide-.22,f));}
  return best;
}
void main(){
  vec2 w=vP.xz;vec3 v=eye-vP;float far_=length(v);v/=far_;float t=time*.35,px=far_*perPixel/max(.05,v.y),close=smoothstep(70.,30.,far_);
  float a=mix(.5,noise(vec2(w.x*.7+t*.3,w.y*2.6+t)),smoothstep(.30,.10,px)),b=mix(.5,noise(w*vec2(2.1,9.)-vec2(t*.6,t*1.3)),smoothstep(.085,.03,px)),still_=noise(w*.045+vec2(t*.05,0.));vec2 bend=vec2(a+.4*b-.7,b-.5)*mix(.22,1.,smoothstep(.45,.75,still_));float edge=0.;
  if(close>0.){
    for(int i=0;i<${RINGS};i++)if(rings[i].w>0.){vec3 c=circle_(w-rings[i].xy,rings[i].z,rings[i].w,px);bend+=c.xy*2.2;edge+=c.z;}
    vec2 g=w/6.,i=floor(g-.5);for(int k=0;k<4;k++){vec2 o=i+vec2(k&1,k>>1);float h=hash(o+7.),every=9.+17.*h,age=fract(time/every+hash(o+31.))*every;if(age<4.5){vec3 c=circle_(w-(o+.5+.7*(vec2(hash(o+3.),hash(o+11.))-.5))*6.,age,.30,px);bend+=c.xy*1.6;edge+=c.z;}}
    edge*=close;
  }
  vec4 h=mirrorView*vec4(vP,1.);vec2 uv=h.xy/h.w*.5+.5;vec3 refl=textureLod(reflection,clamp(uv+bend*vec2(.016,.007),.002,.998),0.).rgb;
  vec2 lu=(w-landAt)/landSize+.5;float deep=6.;
  if(hasLand>1.5){vec2 a=abs(w-focus.xz);if(max(a.x,a.y)<landSize*.5-17.)deep=waterY-textureLod(landMap,w/landSize,0.).r;}
  else if(hasLand>.5&&max(abs(lu.x-.5),abs(lu.y-.5))<.5)deep=waterY-textureLod(landMap,lu,0.).r;
  if(deep>30.)discard;          // a hole in the floor, and no lake: the water ends at its walls (waydown.js)
  float f=pow(1.-max(0.,v.y),2.2),lr=lum3(refl),dyed=1.-min(refl.r,min(refl.g,refl.b))/max(max(refl.r,max(refl.g,refl.b)),1e-4);dyed*=smoothstep(.05,.25,lr);          // what glows keeps its color in the water, and more of its light
  vec3 c=vec3(.0035,.0045,.005)+refl*mix(mix(.42,.75,dyed)/(1.+mix(3.4,.9,dyed)*lr),.80,sunPower)*clamp(.30+.66*f,0.,.96);if(sunPower<.5)c+=column_(uv+bend*vec2(.004,.002),v.y)*(.62+.38*f)*(1.-2.*sunPower);
  // What glows below: the block of light is asked at two depths along the way that one looks, and the nearest lamps, if they lie below the surface.
  vec3 down=normalize(vec3(-v.x,-max(v.y,.30)*1.9,-v.z)),high_=gleam(vP+vec3(0.,.8,0.)),glow_=.60*max(vec3(0.),gleam(vP+down*1.1)-1.05*high_)+.45*max(vec3(0.),gleam(vP+down*3.2)-.9*high_);          // the same block holds the light of lamps above the water. Whatever is brighter above than below does not come from below
  for(int i=0;i<12;i++){vec3 q=lamps[i].xyz-vP;if(lamps[i].w<=0.)continue;if(q.y<-.05){float s=max(0.,dot(q,down)),d=length(q-down*s);glow_+=lampTint[i]*lamps[i].w*exp(-d*d/(.25+.22*s))*exp(-.16*s)*1.3;}}
  c+=glow_*(1.-.6*f)*(1.-.8*sunPower);
  float streak=smoothstep(.735,.76,a*.6+b*.5);c+=(.016+.16*sunPower)*streak*(.3+.7*f);
  float shore=deep+.04*sin(time*.9+w.x*1.3+w.y)+.10*(fbm(w*2.2+t*.4)-.5),line=1.-smoothstep(.02,.045,abs(shore-.05));line=max(line,.6*(1.-smoothstep(.008,.022,abs(shore-.17)))*step(.42,noise(w*3.+t)));
  vec3 tl_=torch.xyz-vP;float tr_=length(tl_),beam_=0.;tl_/=max(tr_,.05);if(torch.w>.001&&tr_<torchReach)beam_=smoothstep(torchDir.w,mix(torchDir.w,1.,.6),dot(-tl_,torchDir.xyz))*pow(1.-tr_/torchReach,1.4)*torch.w;
  c+=vec3(.06+.4*sunPower)*line*hasLand+vec3(.10)*min(1.,edge)+mix(vec3(1.),vec3(1.30,.13,.08),torchRed)*beam_*(.34*line*hasLand+.45*min(1.,edge)+.022+.12*smoothstep(.70,.80,a*.6+b*.5));
  //OWN
  outColor=vec4(air(c,vP),0.);
  outShape=vec4(pack(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),.013,-(viewMatrix*vec4(vP,1.)).z);
  float flow_=gl_FragCoord.y/gap*.42+2.6*bend.x+1.4*bend.y;outHint=vec4(8./255.,clamp(1.-2.*abs(fract(flow_)-.5)-.45*noise(vec2(gl_FragCoord.x/(gap*9.),floor(flow_)*5.)),0.,1.),.45,.02);
}`
export const water = t => t.replace(/void main\(\)\{[\s\S]*$/, () => GLEAM + WET)
// #endregion

// #region ink
// The lines. Where it is dark they are white, and where it is light they are black. The outline of something that stands before a far place is stronger than a line inside of it, and near things have stronger lines than far ones, so that the eye finds the nearest shape first. Between the two, strokes follow the form: the more light, the wider they are, until only the black between them is left, and then nothing. When the great lamp is there, this happens much earlier, so a gray place is a white one with black strokes, and in the dark it is a black one with white strokes.
// What is far away needs few lines, and thin ones. It stands before the mist as a dark shape, in one tone.
// prints: how light the dark is, how wide the lines are, how much color there is, and how far a light runs over its edges (print, below).
// The eyes get used to the dark (pupil, 0 to 1). sight holds how light the last pictures were. The darker it is around, the more the dark parts are raised, but only for eyes that have had time. First one sees farther by small lights, then edges, and at last the space itself.
export const INK = shared => `${shared}
in vec2 xy;out vec4 o;uniform highp sampler2D colors,shapes,hints,bloom,shafts,sight;uniform vec2 size,tanHalf;uniform vec4 prints;uniform float nib,corners,bright;
//PEN
${STROKE}${GLEAM}
vec3 where(vec2 u,float z){return vec3((u*2.-1.)*tanHalf*z,-z);}
// Where many things glow, the air between them shines as well, and it hides what lies behind it. So a trunk that stands far away in a wood is a dark shape before bright air. Three places on the way to whatever one sees are asked how much light there is (gleam.js). Gives the color of this air, and how much of the view it takes.
vec4 airy_(float z){
  vec3 way=world*vec3((xy*2.-1.)*tanHalf,-1.),sum=vec3(0.);float far_=min(z,64.);for(int i=0;i<3;i++)sum+=gleam(eye+way*far_*(.22+.30*float(i)));sum*=.3333;
  float l=lum3(sum);sum=mix(thrown_(sum),sum,.15);return vec4(sum/max(l,1e-4)*.105*l/(l+.25),min(.78,1.-exp(-l*.060*max(0.,far_-6.))));
}
void main(){
  vec4 base=textureLod(colors,xy,0.),s=textureLod(shapes,xy,0.),hint=textureLod(hints,xy,0.);float z=s.w;vec3 c=max(base.rgb,0.);bool sky=z>500.;
  float line=0.,large=0.,crease=0.,outer=0.,body=0.,cap=1.,shut=0.,a=0.,glow=clamp(base.a*1.4,0.,1.),pale_=1.,away_=0.,few=0.,way=mod(floor(hint.r*255.+.5),16.);
  if(!sky){
    vec3 n=unpack(s.xy),p=where(xy,z),pen=penOf(s);vec2 wob=(vec2(noise(gl_FragCoord.xy/19.),noise(gl_FragCoord.xy/19.+40.))-.5)*1.1;away_=smoothstep(14.,74.,z);body=step(14.5,way)*smoothstep(5.,10.,z);float thick=nib*pen.x*prints.y*(.70+.6*noise(gl_FragCoord.xy/47.))*mix(1.1,.62,smoothstep(8.,50.,z)*(1.-body)),step_=.02+z*.012+z*z*.0011;
    for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 u=xy+(vec2(cos(a),sin(a))*thick+wob*.35)/size;vec4 t=textureLod(shapes,u,0.);float zt=t.w;
      if(zt>z+.0001||t.z==s.z){float gap=abs(dot(n,where(u,min(zt,400.))-p))/step_,q=smoothstep(.8,2.2,gap)*step(z,zt);if(t.z!=s.z&&zt<500.)q+=.8*smoothstep(-.01,.9,(zt-z)/(z*z*.0016+.02));line+=q;if(t.z!=s.z)outer+=q;large+=q*smoothstep(.08,.45,(min(zt,400.)-z)/z);if(t.z==s.z)crease+=smoothstep(.10,.42,1.-dot(n,unpack(t.xy)));}}
    // An outline before a far place keeps its strength for long. A line inside of something is weaker, at forty meters half as strong, and from eighty meters on there is none.
    pale_=pen.y*1.1*mix(mix(.85,.50,smoothstep(3.,14.,z))*mix(1.,.5,smoothstep(14.,40.,z))*mix(1.,.10,smoothstep(40.,82.,z)),mix(1.,.45,smoothstep(14.,75.,z)),clamp(large/max(line,.001),0.,1.));crease*=1.-smoothstep(14.,46.,z);
    if(deeply>.5&&abs(s.z-.013)>.00001&&lum3(c)>.014){float turn=hash(gl_FragCoord.xy)*6.283,reach=.62/(z*tanHalf.y*2.);          // corners and contacts are darker. In the dark nobody would see it, and a slow computer leaves it out
      for(int i=0;i<12;i++){float r=(float(i)+.6)/12.,a=turn+float(i)*2.4;vec2 u=xy+vec2(cos(a),sin(a))*r*reach*vec2(size.y/size.x,1.);vec3 q=where(u,textureLod(shapes,u,0.).w)-p;float d2=dot(q,q);shut+=max(0.,dot(n,q)-.02-.004*z)/(d2+.03)*step(d2,.9);}
      shut=1.-exp(-shut*.085);}
    a=airAmount(eye-vec3(0.,0.,z));c*=1.-.80*corners*shut*(1.-a)*(1.-glow);
    vec3 w=world*p+eye;few=step(way,7.)*smoothstep(20.,5.,z)*smoothstep(.60,.85,noise(w.xz*.55+w.y*.8+3.));          // a black thing near the eye carries a few thin strokes
    float by_=smoothstep(4.6,2.6,z)*smoothstep(.38,.54,noise(w.xz*1.3+w.y*1.9));few=max(few,.8*by_*step(way,7.));cap=1.-.17*by_*(1.-glow);          // close to the eye nothing is only white and nothing is only black
    if(sunPower>.3)cap=min(cap,1.-.15*sunPower*smoothstep(.545,.585,fbm(w.xz*.21+w.y*.33+7.))*smoothstep(90.,45.,z));          // when the great lamp passes, every large white sheet keeps a stain with an edge
  }
  // How light it is for the eye, and which color it has.
  vec4 seen_=textureLod(sight,vec2(.5),9.);float l=lum3(c),t=pow(pow(l,1./2.2)*bright,prints.x),used=smoothstep(.0,.95,pupil),lifted=mix(mix(.92,1.12,sunPower),clamp(.22/(seen_.r+.02),1.,2.8),used);vec3 hue=pow(c/max(l,1e-5),vec3(1./2.2));
  // The eyes get used to a color, too. Where one colored light lies on everything, they take it for white. So it never fills the picture: from a third of it on, whatever only throws it back loses the color, the lighter it is the more. What glows keeps it, and so do other colors.
  {vec2 all_=seen_.gb,own_=hue.rb-lum3(hue);float much=length(all_);hue=mix(hue,vec3(1.),.85*smoothstep(.30,.62,much)*smoothstep(.22,.55,t)*max(0.,dot(own_,all_)/(length(own_)*much+1e-4))*(1.-glow));}
  hue=mix(vec3(1.),hue,prints.z);
  t=mix(t*lifted,t,smoothstep(.22,.62,t)*step(1.,lifted));if(sky){t*=mix(smoothstep(-.10,.27,t),1.,max(glow,sunPower));t=mix(t,smoothstep(.10,.90,t),.75*sunPower);}          // in the hall, whatever is dark stands out against the mist
  {float most=mix(.72,1.05,max(glow,sunPower)),q=max(0.,t-.46);t=min(t,.46)+(most-.46)*(1.-exp(-q/(most-.46)));}          // whatever only throws light back stays below whatever gives it. Close to a lamp a wall would be a white sheet otherwise, without a stroke on it
  if(!sky)t*=mix(abs(s.z-.013)<.00001?mix(.34,1.,smoothstep(.14,.44,t)):mix(.40,1.,smoothstep(.03,.25,t)),1.,max(glow,sunPower));          // what is nearly black stays black, so that there is somewhere to look. Water (.013) most of all, however well the eyes are used to the dark
  if(!sky&&away_>0.){float q=t*13.;t=mix(t,(floor(q)+smoothstep(.36,.64,fract(q)))/13.,.8*away_*(1.-glow));}          // far away there are only a few tones, each of them flat, as in a print from wood
  float share=min(cap,smoothstep(mix(.19,.035,sunPower),mix(.92,.60,sunPower),t)),thin=.055*few*smoothstep(.15,.8,pupil)*(1.-smoothstep(.05,.16,t)),lines_=way>7.5&&way<9.5||max(share,thin)<=0.||share>=1.?0.:stroked(max(share,thin),xy,hint.g),mark=way>7.5&&way<9.5||share<=0.||share>=1.?share:lines_;
  float dyed=(1.-glow)*smoothstep(.20,.62,1.-min(c.r,min(c.g,c.b))/max(max(c.r,max(c.g,c.b)),1e-4));          // in the light of a plant, a stroke has the color of that light. White would take it away
  float inked=mix(t*mix(.80,.42,smoothstep(.02,.22,share)),mix(t*1.35+.04,mix(mix(.86,1.,max(glow,sunPower)),.64,dyed),smoothstep(.16,.62,t)),mark);          // between strokes it is blacker than where there are none
  if(way>7.5&&way<9.5)inked=max(inked,t);          // where nobody hatches, a tone is a tone
  float out_=sky?t:mix(inked,t,max(max(smoothstep(.10,.72,a),glow),away_));out_=max(out_,step(share,thin)*lines_*.34);
  // A figure is one filled shape. In the light of a hand lamp it has a white side and a black one, and everywhere else it is black: before white paper when the great lamp passes, and before the mist in the dark.
  float fill=mix(mix(.03+.30*t,.80,smoothstep(.44,.52,t)),.035,sunPower);out_=mix(out_,fill,body*(1.-glow));
  vec3 k=out_*hue;{vec3 q=k*1.35;q/=max(1.,max(q.r,max(q.g,q.b)));k=mix(k,mix(q,vec3(1.),.10),glow);}          // whatever glows is the brightest thing around it, and keeps its color
  float edge=clamp(max(line*.42,crease*.20),0.,1.)*pale_*(1.-.92*smoothstep(.10,.62,a)),flip=max(smoothstep(.36,.60,t),smoothstep(.25,.6,glow));edge*=(1.-.92*smoothstep(.45,.85,glow))*(1.-step(8.5,way)*step(way,9.5))*(1.-step(7.5,way)*step(way,8.5)*smoothstep(.15,.4,glow));          // what glows needs no outline, and a small light would disappear under it. Small ones that ask for no strokes (tone 'white') get none either, even while they are dim, and whatever is only drawn on something else (tone 'bare') never has one
  float pale=mix(.24,.46,smoothstep(.15,.75,pupil))+.62*smoothstep(.10,.46,t)*(1.-.5*sunPower);
  // Its outline is as clear at forty meters as at ten. On white paper it needs none, only thin white lines inside, as long as one can see so much.
  if(body>0.){float rim=clamp(outer*.62,0.,1.),in_=clamp((line-outer)*.5+crease*.24,0.,1.)*smoothstep(30.,12.,z);edge=mix(edge,max(rim*(1.-sunPower),in_*mix(.55,.8,sunPower)),body*(1.-glow));flip=mix(flip,step(.5,fill),body);pale=mix(pale,.92,body);}k=mix(k,mix(vec3(min(1.,pale))*mix(vec3(1.),hue,.35),k*.10,flip),edge*.92);
  vec3 lin=pow(max(k,0.),vec3(2.2)),halo=textureLod(bloom,xy,0.).rgb;halo=mix(vec3(lum3(halo)),mix(thrown_(halo),halo,smoothstep(.03,.16,lum3(halo))),min(1.,prints.z));if(prints.w>0.){vec4 g=airy_(z);g.a*=(1.-.9*sunPower)*(1.-.95*glow)*(sky?.75:1.)*min(1.,prints.w);lin=mix(lin,mix(vec3(lum3(g.rgb)),g.rgb,min(1.,prints.z))*(.55+.45*pupil),g.a);}lin+=halo*1.55*prints.w;lin+=vec3(.95,1.,1.)*textureLod(shafts,xy,0.).r*.9;
  o=vec4(pow(max(lin,0.),vec3(1./2.2)),clamp(line*.42,0.,1.)*(1.-.8*smoothstep(.1,.9,a)));
}`
// How light is the picture, and how much of it has one and the same color? Every clearly colored look counts as an arrow of length 1 that says which color it is, so many colors cancel each other out. Sixteen looks for each of 256 fields, for the eye and not for the card. The sheet that takes it keeps most of what was there before, so the eyes follow slowly, and what is no number must not get in: it would stay.
export const SIGHT = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors;uniform float slow;
void main(){float s=0.;vec2 tone=vec2(0.);for(int i=0;i<16;i++){vec3 c=textureLod(colors,xy+(vec2(i&3,i>>2)-1.5)/72.,0.).rgb;if(!(dot(c,c)<1e6))continue;c=clamp(c,0.,1.);vec3 q=pow(c,vec3(.4545));s+=pow(dot(c,vec3(.3,.59,.11)),.4545);vec2 way=q.rb-dot(q,vec3(.3,.59,.11));float k=length(way);tone+=way/max(k,1e-4)*smoothstep(.05,.20,k);}o=vec4(vec3(s,tone)/16.,slow);}`
// The paper: black, a little rough, and darker in the corners.
const SHEET = `vec3 c=smoothed(p);float g=.55*noise(p*1.7)+.45*hash(floor(p*unit));c+=(g-.5)*(.020+.035*smoothstep(.0,.35,lum(c)))*min(turned.z,2.);
  vec2 q=part.xy+xy*part.zw;c*=1.-.24*turned.w*smoothstep(.45,1.,length((q-vec2(.5,.52))*vec2(1.05,1.)));c=mix(vec3(lum(c)),c,turned.y);o=vec4(c,1.);`
// The marks that this world wears. A program that knows no others is ready much sooner. Whoever wears another one is drawn plain: cap, opal, agate, film, mossy and crown belong to the island.
const WORN = { parts: ['plain', 'stone', 'bark', 'leaf', 'skin', 'land', 'metal', 'veil', 'iron', 'glass', 'wall', 'floor', 'steel', 'sign'], casts: ['plain', 'stone', 'bark', 'leaf', 'skin', 'metal', 'iron', 'steel'] }
export const scratch = handmade('Scratch', { pen: 'return vec3(1.05,1.,0.);', body: SHEET, gap: 4.4 })
// #endregion

// #region gloom
let made = 0
// Everything that a stage needs to know (stage.js, own). dark: the shared state of a world, or a lambda that gives it (dark.js). It is read once for every picture. Without it, the numbers in uniforms stay as somebody has set them. pillars: a lambda that gives those of the land, [{ at: [x, z], wide, deep }], because they throw their shadows over everything when the great lamp passes. ways: a lambda that gives the ways that have been laid on the land (lanes.js).
export const gloom = asks('gloom', { seed: 1, wide: 400, deep: 470, high: 340, dark: null, pillars: null, ways: null }, given => {
  const u = {
    torch: uni(new T.Vector4(0, 0, 0, 0)), torchDir: uni(new T.Vector4(0, 0, -1, CONE)), torchReach: uni(REACH), torchMapped: uni(0), torchMap: uni(null), torchView: uni(new T.Matrix4()), great: uni(new T.Vector4(0, 319, -470, 0)), hush: uni(new T.Vector4(0, 0, 0, 1)), stir: uni(new T.Vector4(0, 0, 0, 0)), lure: uni(new T.Vector4(0, 0, 0, 0)), board: uni(new T.Vector4(0, 0, 0, 0)), rings: uni(Array.from({ length: RINGS }, () => new T.Vector4())), prints: uni(new T.Vector4(1, 1, 1, 1)), pupil: uni(1), torchRed: uni(0), grains: uni(grainsOf()), struck: uni(new T.Vector4(0, 0, 0, 0)),
    lampTint: uni(Array.from({ length: 12 }, () => new T.Vector3(1, 1, 1))), hall: uni(new T.Vector4(given.wide, given.deep, given.high, 0)),
  }, vault = new Vault(given, u), gleam = new Gleam(u)
  return {
    kind: 'gloom', name: `gloom ${++made}`, shared, surface, sky: t => t, water, ink: INK, sight: SIGHT, press: scratch, worn: { parts: WORN.parts.map(n => MARKS[n]), casts: WORN.casts.map(n => MARKS[n]) }, uniforms: u, was: null, slow: false, vault, gleam, ways: given.ways,
    // How it is printed. Each number goes from 0 to 2, and 1 is as usual. light: how light the dark is. lines: how wide the lines are. strokes: how many there are. color: how much color, 0 for none. glow: how far a light runs over its edges. A world may bring its own (world.now.dark.print).
    print: { light: 1, lines: 1, strokes: 1, color: 1, glow: 1 }, get gap() { const { strokes = 1 } = this.dark?.print ?? this.print; return 2 ** (.5 * (1 - strokes)) },
    // Another floor: the same look, and another hall.
    to(seed) { vault.to(seed); return this },
    get dark() { return typeof given.dark === 'function' ? given.dark() ?? DARK : given.dark },
    // How bright is this part, for whatever stands near it?
    felt(node) { const m = node.matrix, { dark } = this; return dark ? felt(dark, node.paint.glow, m[12], m[13], m[14]) : node.paint.glow % 8 },
    // #region tell
    // Once for every picture: where is the great lamp, what do the visitor and his lamp do, and how far does the silence around him reach?
    tell(stage) {
      const { time, settings, U, camera } = stage, { light = 1, lines = 1, color = 1, glow = 1 } = this.dark?.print ?? this.print, fine = stage.constructor.fine; if (fine < .76) this.slow = true; else if (fine > .9) this.slow = false; vault.own.deeply.value = this.slow ? 0 : 1; vault.own.plain.value = this.slow ? 1 : 0; vault.tend(camera.position, time); U.unlined.value = Math.max(U.unlined.value, 12);          // whoever is smaller than a dozen pixels has no line of his own, and a slow computer sees no rooms behind the windows of the hall, and no shadows of its pillars
      this.gleam.tend(stage); u.prints.value.set(2 ** (.75 * (1 - light) - .07), 2 ** (lines - 1), color < 1 ? color : 1 + .5 * (color - 1), glow)
      const { dark, was } = this, [, , power = 1] = settings.sun, { where, near = 0 } = settings.sun, eye = camera.position, dt = was === null ? 1e3 : Math.min(.25, Math.max(0, time - was)), go = (v, to, rate, t = dt) => v + (to - v) * (1 - Math.exp(-t * rate)); this.was = time; const wall = performance.now() / 1000, real = dt > 9 ? 1e3 : Math.min(3, wall - (this.wall ?? wall)); this.wall = wall          // on a slow computer the world runs slower than the clock on the wall. Eyes and lamps do not
      u.hall.value.w = where ? near : power; if (where) { U.sunDir.value.set(where[0] - eye.x, where[1] - eye.y, where[2] - eye.z).normalize(); u.great.value.set(...where, power) } else { const { x, y, z } = U.sunDir.value, far = 319 / Math.max(.1, y); u.great.value.set(eye.x + x * far, 319, eye.z + z * far, power) }
      if (!dark) return; const { lamp } = dark, t = u.torch.value, h = u.hush.value; Object.assign(dark, { flare: where ? power : 0, near: where && power > 0 ? 1 : near }); const { x, y, z } = u.great.value; (dark.great ??= {}).at = [x, y, z]; u.stir.value.set(eye.x, eye.y, eye.z, dark.noise); u.rings.value.forEach((v, i) => { const r = dark.rings?.[i], age = r ? time - r.t : 9; if (r && age >= 0 && age < 6) v.set(r.x, r.z, age, r.strength); else v.set(0, 0, 0, 0) })
      if (dark.leads) u.board.value.set(...dark.leads.board, 0)          // to which place the pulses run (alive.js)
      const { red = 0 } = lamp, full = 1.45 * (1 - .7 * (lamp.dim ?? 0)) * (1 - .2 * red), goal = lamp.on ? full : 0, bright = lamp.power === undefined ? go(t.w, goal, goal > t.w ? 18 : 26, real) : full * lamp.power, long = Math.hypot(...lamp.to) || 1; t.set(...lamp.at, bright < .004 ? 0 : bright); u.torchDir.value.set(...lamp.to.map(v => v / long), lamp.cone ?? CONE); u.torchReach.value = lamp.reach ?? REACH
      { const q = dark.tone, age = q ? time - q.t : 99, r = 20 * age; u.torchRed.value = red; u.struck.value.set(q?.at[0] ?? 0, q?.at[2] ?? 0, r, age >= 0 && r < 76 ? Math.min(1, 9 * age) * (1 - r / 76) ** .6 : 0) }          // a red light, and a tone that somebody has struck
      const open = 1 - Math.max(Math.min(1, t.w) * .55 * (1 - .85 * red), power), eyes = dark.eyes ?? 1; dark.eyes = dt > 9 ? open : open < eyes ? go(eyes, open, 3.4, real) : Math.min(open, eyes + real / 10); u.pupil.value = dark.eyes          // the great lamp blinds within a second, and then it takes ten seconds of darkness. A lamp in the hand blinds half as much
      const wide = 17 * dark.noise; h.set(eye.x, eye.z, wide > h.z ? Math.min(wide, h.z + 15 * dt) : go(h.z, wide, .45), go(h.w, dark.calm, dark.calm > h.w ? .8 : 4))          // a circle of darkness runs outwards, and comes back slowly
    },
    // #endregion
  }
})
// #endregion
