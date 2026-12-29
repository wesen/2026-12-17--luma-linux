// Adrift: small things in the air, thousands of them. Specks that stream with the wind, spores that rise, petals and leaves that tumble, embers, fireflies, rain and flakes.
// Nobody remembers where one of them is. The card works it out for every picture from the time and four numbers of luck, inside of a box that goes along with the eye. All of them together are one order.
import * as T from '../vendor/three.module.min.js'
import { asks, fail, kindOf, nearest, resolve } from './core.js'
import { WORDS } from './stage.js'

const uni = value => ({ value })

// #region kinds
// How many of each there are when it is as thick as usual (1), and what it is.
export const ADRIFT = {
  drift: { many: 1500, says: 'pale specks that stream with the wind and come in waves' }, spores: { many: 420, says: 'points of light that rise slowly' }, petals: { many: 480, says: 'petals that tumble down' }, leaves: { many: 280, says: 'leaves that swing from side to side while they fall' },
  embers: { many: 260, says: 'sparks that rise and flicker' }, fireflies: { many: 200, says: 'lights that go round near the ground and blink, when it is dark' }, rain: { many: 2200, says: 'rain' }, flakes: { many: 1100, says: 'ash or snow' },
}
const KINDS = Object.keys(ADRIFT)
// What a place says: { petals: 1, spores: .5 }. breath: a number or a lambda, 0 as usual, 1 for a gust that carries many more specks.
export const checkedAir = (what, where = '.adrift()') => {
  if (kindOf(what) !== 'object') fail('E567', `${where} takes amounts by name, not a ${kindOf(what)}`, 'For example { petals: 1, spores: 0.5 }.')
  for (const [k, v] of Object.entries(what)) { if (!ADRIFT[k]) { const near = nearest(k, KINDS); fail('E567', `${where} does not know what '${k}' is`, near ? `Did you mean '${near}'?` : `There are ${KINDS.join(', ')}.`) } if (!(['function', 'live', 'param'].includes(kindOf(v)) || v >= 0 && v <= 4)) fail('E567', `${where} takes amounts between 0 and 4, and '${k}' is ${v}`, '1 is as thick as usual.') }
  return what
}
export const adriftOf = asks('adrift', { breath: 0 }, (what, { breath }) => ({ what: checkedAir(what), breath }))
// #endregion

// #region program
const MOVED = `
in vec2 corner;in vec4 luck;in float kind;
out vec2 vAt;out vec3 vP;flat out vec4 vTint;flat out vec3 vHow;
uniform float time,wind,breath,mist;uniform vec2 shift,windTurn,turned_[8];uniform vec3 eye,focus;uniform highp sampler2D amounts,heights;uniform highp usampler2D zones;uniform vec4 sheet;
uniform vec3 c_foam,c_light,c_mint,c_petal,c_flower,c_stain,c_wood,c_straw,c_sun,c_sky,c_haze,c_turf,c_water;
vec2 blown(vec2 v){return vec2(windTurn.x*v.x-windTurn.y*v.y,windTurn.y*v.x+windTurn.x*v.y);}
float dark(){return 1.-smoothstep(.10,.34,dot(c_sky,vec3(.3,.59,.11)));}
void main(){
  int k=int(kind+.5);float blow=.25+.75*wind,t=time*(.8+.4*luck.w)+luck.z*70.;vec3 box=k==6?vec3(26.,13.,26.):k==5?vec3(44.,2.6,44.):vec3(54.,k==0?15.:12.,54.),go,sway=vec3(0.);
  if(k==0){go=vec3(2.3,.0,.5)*blow*(1.+1.4*breath);sway=vec3(0.,.55*sin(t*.8+luck.x*9.)+.2*sin(t*2.1),.7*sin(t*.45+luck.y*9.));}
  else if(k==1){go=vec3(.35*blow,.26+.2*luck.w,.1);sway=vec3(.5*sin(t*.7),0.,.5*cos(t*.55));}
  else if(k==2){go=vec3(1.05*blow,-.42-.25*luck.w,.25*blow);sway=vec3(.35*sin(t*1.3),0.,.35*cos(t*1.1));}
  else if(k==3){go=vec3(.7*blow,-.55-.3*luck.w,.2*blow);sway=vec3(.8*sin(t*.9),.12*sin(t*1.8),.5*cos(t*.9));}
  else if(k==4){go=vec3(.8*blow,.7+.6*luck.w,.2);sway=vec3(.3*sin(t*2.3),0.,.3*cos(t*1.9));}
  else if(k==5){go=vec3(0.);sway=vec3(1.6*sin(t*.31),.5*sin(t*.47),1.6*cos(t*.27));}
  else if(k==6){go=vec3(1.6*blow,-9.5,.4*blow);}
  else{go=vec3(1.1*blow,-.6-.3*luck.w,.3*blow);sway=vec3(.4*sin(t*.8),0.,.4*cos(t*.7));}
  vec2 by=k==0?vec2(2.3,.5):k==1?vec2(.35,0.):k==2?vec2(1.05,.25):k==3?vec2(.7,.2):k==4?vec2(.8,0.):k==6?vec2(1.6,.4):k==7?vec2(1.1,.3):vec2(0.);
  go.xz=blown(go.xz);by=blown(by);vec3 p=luck.xyz*box+go*mod(time,3600.)+sway;p.xz+=by*(k==0?shift.y:shift.x)+turned_[k];p.xz=eye.xz+mod(p.xz-eye.xz+.5*box.xz,box.xz)-.5*box.xz;
  ivec2 c=ivec2(floor((p.xz-sheet.xy)/max(sheet.z,.01)+.5));bool on=sheet.w>.5&&all(greaterThanEqual(c,ivec2(0)))&&all(lessThan(c,ivec2(int(sheet.w))));
  float low=on?texelFetch(heights,c,0).r:sheet.w>.5?0.:focus.y-1.;p.y=max(low,k==0||k==6||k==7?min(low,eye.y-3.):low)+mod(p.y,box.y)+(k==5?.25:.05);
  int zone=on?int(texelFetch(zones,c,0).r):0;float much=texelFetch(amounts,ivec2(k,min(zone,textureSize(amounts,0).y-1)),0).r;
  if(k==0)much*=(.25+1.5*smoothstep(.2,.8,.5+.5*sin(dot(p.xz,blown(vec2(.11,.05)))-.5*(time*blow+shift.x))))*(.55+1.6*breath);if(k==5)much*=dark();
  vec2 out_=abs(p.xz-eye.xz)/(.5*box.xz);float edge=1.-smoothstep(.72,1.,max(out_.x,out_.y)),up_=mod(luck.y+0.,1.),there=step(fract(luck.w*7.31+luck.x*3.7+luck.z),much*.5)*edge,near=length(p-eye);
  there*=smoothstep(.35,1.1,near);vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float size=.05,a=1.,add_=0.;vec3 tint;
  if(k==0){size=.026+.050*luck.w*luck.w;tint=mix(c_foam,c_light,.25+.5*luck.x)*1.06;a=.90;vec3 d=normalize(go);vec3 s=normalize(cross(d,p-eye));x=d*(1.6+1.2*breath);y=s*.8;}
  else if(k==1){size=.060+.075*luck.w;tint=mix(c_light,c_mint,luck.x);a=.30;add_=1.;}
  else if(k==2||k==3){float u=t*(1.3+luck.x),v=t*(.9+luck.y);x=normalize(vec3(cos(u),.5*sin(v),sin(u)));y=normalize(cross(x,vec3(sin(v),cos(v)*.8,.4)));size=k==2?.066+.050*luck.w:.095+.085*luck.w;tint=k==2?mix(c_petal,c_flower,.55*step(.6,luck.x)):luck.x<.4?c_stain:luck.x<.75?c_wood:c_turf;tint*=.72+.40*abs(dot(normalize(cross(x,y)),vec3(.3,.9,.2)));}
  else if(k==4){size=.040+.05*luck.w;tint=mix(c_flower,c_sun,luck.x)*1.4;a=.60;add_=1.;there*=.45+.55*sin(t*9.+luck.x*40.);}
  else if(k==5){size=.13;tint=mix(c_light,c_mint,.35*luck.x)*1.4;a=.60;add_=1.;there*=smoothstep(.0,.7,sin(t*1.4+luck.x*30.));}
  else if(k==6){size=.011;x=normalize(cross(go,p-eye));y=normalize(go)*34.;tint=mix(c_haze,c_foam,.5);a=.34;}
  else{size=.022+.022*luck.w;tint=mix(c_foam,c_haze,luck.x);a=.85;}
  float small=max(1.,.0016*near/size*(k==6?.6:1.));size*=small;a/=small;                    // never narrower than a pixel. What is so far away is fainter instead
  p+=(x*corner.x+y*corner.y)*size*step(.001,there);vP=p;vAt=corner;vTint=vec4(tint,a*there);vHow=vec3(float(k),add_,luck.x);
  gl_Position=there<=.001?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`
const SEEN = `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec2 vAt;in vec3 vP;flat in vec4 vTint;flat in vec3 vHow;
void main(){
  float k=vHow.x,a=vTint.a,r=length(vAt);vec3 c=vTint.rgb;
  if(k>1.5&&k<3.5){                                         // a petal has a notch at its tip, a leaf has a point and a rib
    float v=vAt.y*.5+.5,w=k<2.5?.92*sqrt(max(0.,v))*(1.-.25*v*v)*(1.-smoothstep(.86,1.02,v+.22*(1.-abs(vAt.x)*2.2))):.75*sqrt(max(0.,v))*(1.-v)*1.9;if(abs(vAt.x)>w)discard;c*=1.-.35*(1.-smoothstep(.03,.09,abs(vAt.x)))*step(2.5,k);c=mix(c,c*.45,smoothstep(w-.22,w-.05,abs(vAt.x))*.6);
  }else if(k>5.5&&k<6.5)a*=1.-abs(vAt.x)*.5;else a*=k<.5||k>6.5?1.-smoothstep(.55,1.,r):exp(-3.2*r*r)*(1.-smoothstep(.8,1.,r))+1.4*(1.-smoothstep(.12,.3,r));
  float haze=airAmount(vP);if(a<.004)discard;c=vHow.y>.5?c*a*(1.-.8*haze):air(c,vP)*a;outColor=vec4(c,vHow.y>.5?0.:a);outShape=outHint=vec4(0.);
}`
// #endregion

// #region adrift
// How far each kind goes east and south in a second when the usual wind blows, and what it goes south without any wind. The same numbers stand in MOVED.
const GOES = [[2.3, .5], [.35, 0, .1], [1.05, .25], [.7, .2], [.8, 0, .2], [0, 0], [1.6, .4], [1.1, .3]]
export class Adrift {
  constructor(stage, sheer) {
    this.stage = stage; this.amounts = null; this.blank = blankOf(); this.U = { ...stage.U, breath: uni(0), shift: uni(new T.Vector2()), turned_: uni(KINDS.map(() => new T.Vector2())), amounts: uni(null), heights: uni(this.blank.heights), zones: uni(this.blank.zones), sheet: uni(new T.Vector4()) }
    this.mesh = sheer(new T.Mesh(new T.InstancedBufferGeometry(), null)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; stage.scene.add(this.mesh)
  }
  // what: { what: { petals: 1 }, breath } of the place, and the same by region. c: the time and the sliders, for amounts that are lambdas.
  set(own, regions, charted, c) {
    const list = regions?.list.some(r => r.air) ? regions.list.map(r => ({ ...own?.what, ...r.air })) : [own?.what ?? {}], now = list.map(w => KINDS.map(k => w[k] === undefined ? 0 : Math.max(0, +resolve(w[k], c) || 0))), key = JSON.stringify(now)
    this.U.breath.value = Math.max(0, Math.min(1.5, +resolve(own?.breath ?? 0, c) || 0)); const used = KINDS.map((_, k) => now.reduce((m, a) => Math.max(m, a[k]), 0))
    this.keepWay(); if (key !== this.key) {
      this.key = key; const t = this.amounts; if (t?.image.height !== now.length) { t?.dispose(); this.amounts = new T.DataTexture(new Float32Array(4 * KINDS.length * now.length), KINDS.length, now.length, T.RGBAFormat, T.FloatType) }
      now.forEach((a, r) => a.forEach((v, k) => { this.amounts.image.data[4 * (r * KINDS.length + k)] = v / Math.max(1, used[k]) * 2 })); this.amounts.needsUpdate = true; this.U.amounts.value = this.amounts
      const kinds = used.map(v => Math.ceil(Math.max(0, v))).join(); if (kinds !== this.kinds) { this.kinds = kinds; this.fill(used) }
    }
    if (this.charted !== charted) { this.charted = charted; const V = charted?.U; this.U.heights.value = V?.heights.value ?? this.blank.heights; this.U.zones.value = V?.zones.value ?? this.blank.zones; this.U.sheet.value.copy(V?.sheet.value ?? new T.Vector4()) }
    this.mesh.visible = this.many > 0; this.mesh.geometry.instanceCount = Math.round(this.many * Math.min(1, this.stage.constructor.fine))
  }
  // How far something has gone is its pace times the time. When the pace changes, as with every breath, the way behind it has to stay as it was, or all of them would jump. shift holds the difference: x for all that goes with the wind, y for the specks, which feel the breath too.
  // When the wind turns, the way behind them keeps its old direction, and turned_ holds that: one number east and one south for every kind.
  keepWay() {
    const { wind, breath, shift, windTurn, turned_ } = this.U, t = (this.stage.time ?? 0) % 3600, blow = .25 + .75 * wind.value, pace = [blow, blow * (1 + 1.4 * breath.value)], was = this.pace, { x: c, y: s } = windTurn.value, [c0, s0] = this.faced ?? [c, s]; this.pace = pace; this.faced = [c, s]
    if (!was || t < this.when) { shift.value.set(0, 0); turned_.value.forEach(v => v.set(0, 0)) } else {
      if (c !== c0 || s !== s0) GOES.forEach(([x, z, more = 0], k) => { const far = was[k ? 0 : 1] * this.when + shift.value[k ? 'x' : 'y'], a = x * far, b = z * far + more * this.when; turned_.value[k].x += (c0 - c) * a - (s0 - s) * b; turned_.value[k].y += (s0 - s) * a + (c0 - c) * b })
      shift.value.x += (was[0] - pace[0]) * t; shift.value.y += (was[1] - pace[1]) * t
    } this.when = t
  }
  fill(used) {
    const list = [], kind = []; let s = 0x9e3779b9; const luck = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 }
    used.forEach((v, k) => { for (let i = 0, n = v > 0 ? Math.round(ADRIFT[KINDS[k]].many * Math.max(1, v)) : 0; i < n; i++) kind.push(k) }); for (let i = kind.length - 1; i > 0; i--) { const j = Math.floor(luck() * (i + 1)); [kind[i], kind[j]] = [kind[j], kind[i]] } for (const _ of kind) list.push(luck(), luck(), luck(), luck())          // they are mixed, so a slow computer can draw the first half of the list
    const g = this.mesh.geometry; g.dispose(); delete g._maxInstanceCount; g.setAttribute('corner', new T.BufferAttribute(Float32Array.of(-1, -1, 1, -1, 1, 1, -1, 1), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('luck', new T.InstancedBufferAttribute(Float32Array.from(list), 4)); g.setAttribute('kind', new T.InstancedBufferAttribute(Float32Array.from(kind), 1)); g.instanceCount = this.many = kind.length
  }
  // The air of the place belongs to the program, so it is written again when that changes.
  materials() {
    const { bare } = this.stage; if (this.from === bare) return; this.from = bare; this.mesh.material?.dispose?.()
    this.mesh.material = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.U, vertexShader: MOVED, fragmentShader: this.stage.rework(WORDS.SHARED + SEEN), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor })
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material?.dispose?.(); this.amounts?.dispose(); this.stage.scene.remove(this.mesh) }
}
// #endregion
let blank = null
const blankOf = () => blank ??= (() => { const h = new T.DataTexture(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType), z = new T.DataTexture(new Uint8Array(1), 1, 1, T.RedIntegerFormat, T.UnsignedByteType); z.internalFormat = 'R8UI'; z.unpackAlignment = 1; for (const t of [h, z]) { t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true } return { heights: h, zones: z } })()
