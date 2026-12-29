// Wisps: small things in the air above a certain point, as signs for whoever looks around. Smoke over a chimney, specks that rise from a crack, midges that dance in the evening, something that flashes, the spray of a fall, a long plume in the wind.
// Nobody remembers them. The card works out for every picture where each of them is, from the time and four numbers of luck. All points together are two orders: one for smoke, which has a surface and gets an ink line, and one for whatever is only light or a dot.
import * as T from '../vendor/three.module.min.js'
import { fail, kindOf, nearest, reader, resolve } from './core.js'
import { WORDS } from './stage.js'
import { color } from './palettes.js'
import { MARKS, TONES } from './press.js'
import { seenThrough } from './charted.js'

const uni = value => ({ value })

// #region kinds
// many: how many of them belong to one point. reach: from how many meters away one can see them. Both are for size 1.
export const WISPS = {
  smoke: { many: 46, reach: 260, says: 'smoke that rises nine meters and bends with the wind' }, specks: { many: 36, reach: 90, says: 'points of light that rise five meters, straight out of the ground' }, midges: { many: 30, reach: 55, says: 'dark points that dance around it' },
  glint: { many: 1, reach: 140, says: 'a star that flashes for a moment, again and again, and with every step one takes' }, spray: { many: 110, reach: 120, says: 'drops and fine mist, as at the foot of a fall' }, plume: { many: 520, reach: 600, says: 'pale specks that stream out and go with the wind for forty seconds' },
  puffs: { many: 84, reach: 400, says: 'round clouds that come out one behind the other, go with the wind for 30 meters, and sink' },
}
const cloudy = w => w.kind === 'smoke' || w.kind === 'puffs'          // these have a surface and an ink line, all others are light
const KINDS = Object.keys(WISPS), OWN = ['size', 'much', 'tint', 'every', 'lasts', 'from']
// What a place says: a list of points, each with the name of what rises there: [{ smoke: [4, -8] }, { midges: [1, 1.6, 2], size: 1.4 }]. [x, z] lies on the ground, [x, y, z] at a height of its own.
export const wispsOf = list => {
  if (!Array.isArray(list)) fail('E568', `.wisps() takes a list, not a ${kindOf(list)}`, 'For example .wisps([{ smoke: [4, -8] }, { midges: [1, 1.6, 2] }]).')
  return list.map((w, i) => {
    if (kindOf(w) !== 'object') fail('E568', `number ${i} of .wisps() is a ${kindOf(w)}`, 'Each of them is written as { smoke: [4, -8] }.')
    const kind = KINDS.find(k => k in w), odd = Object.keys(w).find(k => k !== kind && !OWN.includes(k)); if (!kind || odd) { const near = nearest(String(odd ?? ''), [...KINDS, ...OWN]); fail('E568', odd ? `.wisps() does not know what '${odd}' is` : `number ${i} of .wisps() does not say what rises there`, near ? `Did you mean '${near}'?` : `There are ${KINDS.join(', ')}, and each may have ${OWN.join(', ')}.`) }
    const at = w[kind]; if (typeof at !== 'function' && !(Array.isArray(at) && [2, 3].includes(at.length) && at.every(Number.isFinite))) fail('E568', `${kind} of .wisps() needs a point`, `For example { ${kind}: [4, -8] } on the ground, or { ${kind}: [4, 2.5, -8] }.`)
    return { size: 1, much: 1, tint: null, every: 0, lasts: 0, from: 0, ...w, kind, at }
  })
}
// #endregion

// #region program
// A point is four times four numbers: where it is and how large; what it is, how much of it there is, and its rhythm; its color, and when the rhythm begins; and a second color.
const POINT = `
in vec2 corner;in vec4 luck;in vec2 who;
uniform float time,wind;uniform vec2 windTurn;uniform vec3 eye;uniform highp sampler2D points_;
vec4 row(int k){return texelFetch(points_,ivec2(k,int(who.x+.5)),0);}
vec3 blow(){return vec3(windTurn.x-.22*windTurn.y,0.,windTurn.y+.22*windTurn.x)*(.25+.75*wind);}
// Some points give something only for a while, again and again: every so many seconds, for so long. since: how many seconds ago this one began. Did something come out at that moment?
float given(float since){vec4 b=row(1);return b.z<=0.?1.:step(mod(time-since-row(2).w,b.z),b.w);}
vec3 right_(){return vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);}vec3 above_(){return vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);}`
const SMOKE = `${POINT}
out vec3 vMid;out vec2 vCorner;flat out vec4 vA;flat out vec3 vB;
void main(){
  // It rises slower and slower, bends with the wind, and curls. Every puff grows, drifts a little to its own side, and is eaten away at the end.
  vec4 a=row(0),b=row(1),c=row(2),d=row(3);float size=a.w,life=9.,age=fract(time/life+who.y),s=age*life,q=luck.z*6.283;vec3 p=a.xyz,go=blow();
  p.y+=9.*size*age*(1.35-.35*age);p+=go*size*(3.6*age*age+.4*age);p+=size*(.04+.75*age)*vec3(sin(age*7.-time*.62+a.x),0.,cos(age*5.3-time*.47+a.z));p+=size*(.03+.42*age)*vec3(cos(q),.6*sin(q*2.),sin(q));
  float r=size*mix(.17,1.02,pow(age,.8))*(.46+.74*luck.x*luck.x+.14*luck.y)*smoothstep(0.,.05,age)*(1.-smoothstep(.50+.3*luck.y,1.,age))*sqrt(clamp(b.y,0.,1.))*given(s),far=length(a.xyz-eye);r*=1.-smoothstep(.85,1.,far/(260.*max(size,.4)));
  if(b.x>5.5){          // puffs: out of a mouth, a little upwards, away with the wind, and slowly down again
    life=15.;s=age*life;vec2 side=normalize(vec2(-go.z,go.x));float w=luck.z*2.-1.;p=a.xyz+go*size*(1.5*s+.9*(1.-exp(-s*1.6)));p.y+=size*(1.5*(1.-exp(-s*.55))-.015*s*s+(luck.y-.5)*(.3+.12*s)+.16*sin(s*.9+luck.x*6.));p.xz+=side*size*(w*(.22+.13*s)+.25*sin(s*.45+luck.w*6.));
    r=size*mix(.34,1.75,pow(age,.55))*(.45+.75*luck.x)*smoothstep(0.,.035,age)*(1.-smoothstep(.42+.36*luck.y,1.,age))*sqrt(clamp(b.y,0.,1.))*given(s);}
  vMid=p;vCorner=corner*1.08;vA=vec4(mix(c.rgb,d.rgb,.55*age*age),r);vB=d.rgb;gl_Position=r<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+(right_()*corner.x+above_()*corner.y)*r*1.08,1.);
}`
const LIGHT = `${POINT}
uniform vec3 c_light,c_haze;
out vec2 vAt;out vec3 vP;flat out vec4 vTint;flat out vec3 vHow;
void main(){
  vec4 a=row(0),b=row(1),c=row(2);int k=int(b.x+.5);float size=a.w,far=length(a.xyz-eye),there=step(luck.w,b.y),wide=.05,add_=0.,op=1.,shape_=0.,reach=90.;vec3 p=a.xyz,go=blow(),x=right_(),y=above_(),tint=c.rgb;
  if(k==1){float life=4.2+2.4*luck.y,age=fract(time/life+who.y),q=luck.x*6.283+age*4.+time*.3,r=(.06+.34*age*age)*size;p+=vec3(r*cos(q),5.*size*age*(.7+.5*luck.z),r*sin(q))+go*size*.5*age*age;wide=(.045+.050*luck.z)*size;op=1.25*smoothstep(0.,.05,age)*(1.-smoothstep(.60,1.,age))*(.72+.28*sin(time*(5.+4.*luck.y)+luck.x*40.));there*=given(age*life);add_=1.;}
  else if(k==2){float w=2.1+2.6*luck.y,f=luck.x*41.;vec3 d_=vec3(sin(time*w+f)+.5*sin(time*w*2.3+f*1.7),.8*sin(time*w*1.31+f*2.3)+.4*sin(time*w*2.9+f),cos(time*w*.93+f*1.3)+.5*cos(time*w*1.9+f*.7));p+=size*(.30*d_*(.4+.6*luck.z)+.18*vec3(sin(time*.5),.6*sin(time*.83),cos(time*.41)));wide=(.012+.008*luck.z)*(.6+.4*size);there*=given(0.);reach=55.;shape_=1.;}
  else if(k==3){float f=fract(time/(3.2+1.8*luck.y)+luck.x),flash=exp(-pow((f-.5)*11.,2.));vec3 d_=normalize(eye-p);float turn=pow(.5+.5*sin(dot(d_,vec3(61.,23.,-47.))+luck.z*6.),14.);op=clamp(.16+flash+.8*turn,0.,1.)*given(0.);wide=max(.26*size,.018*far)*(.40+.90*op);reach=140.;add_=1.;shape_=2.;}
  else if(k==4){bool mist_=luck.z>.80;float life=mist_?3.4+1.8*luck.y:.7+.7*luck.y,age=fract(time/life+who.y),s=age*life,q=luck.x*6.283;vec2 out_=vec2(cos(q),sin(q));
    if(mist_){p+=size*vec3(out_.x*(.4+1.3*age),.15+1.5*age*luck.y,out_.y*(.4+1.3*age))+go*s*.5;wide=size*(.35+.80*age);op=.10*smoothstep(0.,.25,age)*(1.-smoothstep(.4,1.,age));tint=mix(tint,c_haze,.5);shape_=3.;}
    else{float v=1.2+1.5*luck.y;float up_=2.+2.2*fract(luck.x*5.3+luck.y);p+=size*vec3(out_.x*v*s*.8,up_*s-4.9*s*s,out_.y*v*s*.8);vec3 e_=normalize(vec3(out_.x*v*.8,up_-9.8*s,out_.y*v*.8)),s_=normalize(cross(e_,p-eye));x=e_*2.1;y=s_;wide=(.022+.022*luck.y)*max(.6,size);op=1.-smoothstep(.75,1.,age);}there*=given(s);reach=120.;}
  else{float life=34.+12.*luck.y,age=fract(time/life+who.y),s=age*life;vec3 w=go*2.9;p+=w*s;p.y+=size*(4.5*(1.-exp(-s*.22))+.05*s*(luck.z-.4))+.6*sin(s*.5+luck.x*9.);
    p+=(vec3(luck.x,luck.z,fract(luck.x*7.7+luck.y))-.5)*vec3(2.,1.6,5.)*size*(.25+.16*s);p+=vec3(0.,.8*sin(s*.31+time*.11),1.6*sin(s*.23-time*.07))*size*min(1.,s*.08);tint=mix(c.rgb,c_light,.15+.6*luck.x);vec3 e_=normalize(w),s_=normalize(cross(e_,p-eye));float fades=smoothstep(0.,.03,age)*(1.-smoothstep(.62,1.,age));there*=given(s);reach=600.;
    if(fract(luck.z*13.7)<.12){wide=size*(.8+2.4*age);x=e_*2.6;y=s_*.7;op=.16*fades;shape_=3.;}          // some of them are veils: from far away one sees where the stream goes, and no single speck
    else{wide=(.050+.080*luck.z*luck.z)*max(.7,size);x=e_*1.7;y=s_*.8;op=1.05*fades;}}
  float near=length(p-eye),small=max(1.,.0016*near/max(wide,1e-4));if(shape_<1.5||shape_>2.5){wide*=small;op/=shape_==1.?1.:k==5?sqrt(small):small;}there*=(1.-smoothstep(.8,1.,near/(reach*max(1.,sqrt(size)))))*smoothstep(.25,.9,near);
  p+=(x*corner.x+y*corner.y)*wide;vP=p;vAt=corner;vTint=vec4(tint,op*there);vHow=vec3(shape_,add_,luck.x);gl_Position=op*there<=.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`
const SEEN = `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec2 vAt;in vec3 vP;flat in vec4 vTint;flat in vec3 vHow;
void main(){
  float k=vHow.x,a=vTint.a,r=length(vAt);vec3 c=vTint.rgb;
  if(k<.5)a*=vHow.y>.5?exp(-3.*r*r)*(1.-smoothstep(.8,1.,r))+1.3*(1.-smoothstep(.16,.36,r)):1.-smoothstep(.55,1.,r);
  else if(k<1.5)a*=1.-smoothstep(.62,1.,r);
  else if(k<2.5){vec2 q=abs(vAt);float star=max(0.,1.-r)*(exp(-q.x*22.)+exp(-q.y*22.)+.5*exp(-abs(q.x-q.y)*26.)*step(r,.55));a*=clamp(star*1.3+1.6*(1.-smoothstep(.05,.16,r)),0.,1.6);}          // a star with four long rays and four short ones
  else a*=1.-smoothstep(.1,1.,r);
  float haze=airAmount(vP);if(a<.004)discard;c=vHow.y>.5?c*a*(1.-.7*haze):air(c,vP)*a;outColor=vec4(c,vHow.y>.5?0.:a);outShape=outHint=vec4(0.);
}`
// A puff of smoke is a disc that faces the eye. Every pixel of it works out which way a ball would face there, and from then on it is a surface like all others. Its rim is a little uneven.
const PUFFED = text => text.replace(/in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw,vPace;vec2 vAt;flat in vec4 vData;/, 'in vec3 vMid;in vec2 vCorner;flat in vec4 vA;flat in vec3 vB;vec3 vP,vN,vTint,vShade,vTip,vLocal;vec2 vRaw,vPace,vAt;vec4 vData;')
  .replace('void main(){', () => `void main(){
  float r_=length(vCorner),turn_=atan(vCorner.y,vCorner.x),rim_=.90+.10*sin(turn_*3.+vMid.x*2.+vMid.y);if(r_>rim_)discard;float q_=r_/rim_;vec3 x_=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y_=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vN=normalize(x_*vCorner.x/rim_+y_*.45*vCorner.y/rim_+cross(x_,y_)*(.35+sqrt(max(0.,1.-q_*q_))));vP=vMid+cross(x_,y_)*vA.w*sqrt(max(0.,1.-q_*q_));vTint=vA.rgb;vShade=vB;vTip=vTint;vLocal=vP;vRaw=vec2(.5);vPace=vec2(0.);vData=vec4(.0371,.4,0.,${MARKS.plain + 32 * TONES.white}.);`)
// #endregion

// #region wisps
export class Wisps {
  constructor(stage, sheer) {
    this.stage = stage; this.U = { ...stage.U, points_: uni(null) }; const mesh = () => { const m = new T.Mesh(new T.InstancedBufferGeometry(), null); m.frustumCulled = false; m.matrixAutoUpdate = false; stage.scene.add(m); return m }
    this.smoke = mesh(); this.light = sheer(mesh()); this.light.renderOrder = 6
  }
  // list: the points of the place. c: the time and the sliders, for those that are lambdas. land: whoever says only x and z stands on it.
  set(list, c, land) {
    if (this.list !== list) { this.list = list; this.fill(list); this.at = null } const ground = reader(land ?? 0), pal = this.stage.palette, rows = this.rows; let news = this.pal !== pal; this.pal = pal
    list.forEach((w, i) => {
      if (this.at && !news && typeof w.at !== 'function' && typeof w.much !== 'function' && typeof w.size !== 'function') return; const at = resolve(w.at, c), [x, y, z] = at.length === 2 ? [at[0], ground(at[0], at[1]), at[1]] : at, o = 16 * i, tint = w.tint ?? { smoke: 'foam', specks: 'light', midges: 'ink', glint: 'light', spray: 'foam', plume: 'foam', puffs: 'foam' }[w.kind]
      const now = [x, y, z, Math.max(.01, +resolve(w.size, c) || 0), KINDS.indexOf(w.kind), Math.min(1, Math.max(0, +resolve(w.much, c) || 0)), w.every, w.lasts, ...color(tint, pal), w.from, ...color(cloudy(w) ? w.tint ? w.tint : 'haze' : tint, pal).map(v => cloudy(w) && w.tint ? v * .62 : v), 0]; if (now.some((v, k) => Math.fround(v) !== rows[o + k])) { rows.set(now, o); this.map.needsUpdate = true }
    }); this.at = list; const many = this.stage.constructor.fine; this.light.geometry.instanceCount = Math.round(this.lights * Math.min(1, .4 + .6 * many)); this.smoke.visible = this.smokes > 0; this.light.visible = this.lights > 0
  }
  fill(list) {
    this.map?.dispose(); this.rows = new Float32Array(16 * Math.max(1, list.length)); this.map = new T.DataTexture(this.rows, 4, Math.max(1, list.length), T.RGBAFormat, T.FloatType); this.map.minFilter = this.map.magFilter = T.NearestFilter; this.map.needsUpdate = true; this.U.points_.value = this.map
    let s = 0x9e3779b9; const luck = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 }, make = (mesh, those) => {
      const all = []; list.forEach((w, i) => { if (!those(w)) return; const n = WISPS[w.kind].many; for (let k = 0; k < n; k++) all.push([luck(), luck(), luck(), luck(), i, (k + .35 * luck()) / n]) }); if (mesh === this.light) for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(luck() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] }          // mixed, so a slow computer can leave out the end of the list
      const g = mesh.geometry; g.dispose(); delete g._maxInstanceCount; g.setAttribute('corner', new T.BufferAttribute(Float32Array.of(-1, -1, 1, -1, 1, 1, -1, 1), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('luck', new T.InstancedBufferAttribute(Float32Array.from(all.flatMap(q => q.slice(0, 4))), 4)); g.setAttribute('who', new T.InstancedBufferAttribute(Float32Array.from(all.flatMap(q => q.slice(4))), 2)); g.instanceCount = all.length; return all.length
    }
    this.smokes = make(this.smoke, cloudy); this.lights = make(this.light, w => !cloudy(w))
  }
  // The light and the air of the place belong to the programs, so they are written again when those change.
  materials() {
    const { bare, lens } = this.stage; if (this.from === bare && this.lens === lens) return; this.from = bare; this.lens = lens; for (const m of [this.smoke, this.light]) m.material?.dispose?.(); const common = { glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.U }
    this.smoke.material = new T.ShaderMaterial({ ...common, vertexShader: SMOKE, fragmentShader: seenThrough(PUFFED(bare), lens) })
    this.light.material = new T.ShaderMaterial({ ...common, vertexShader: LIGHT, fragmentShader: this.stage.rework(WORDS.SHARED + SEEN), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor })
  }
  hide() { this.smoke.visible = this.light.visible = false }
  dispose() { this.map?.dispose(); for (const m of [this.smoke, this.light]) { m.geometry.dispose(); m.material?.dispose?.(); this.stage.scene.remove(m) } }
}
// #endregion
