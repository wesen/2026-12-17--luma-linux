// The lightbox: a picture that is lit by true light, one path after another, on the graphics card of the reader.
// trace.js has turned the scene into lists. Here the lists become textures, paths.js follows the light through them, and what comes out is developed:
// a filter takes the last noise away, a curve brings the light to paper, and a press of chapter 17 puts ink on it.
// This file is loaded only when somebody asks for true light.
import * as T from '../vendor/three.module.min.js'
import { Stage, renderer, buffers, pass, screenPass, threeCorners, tallOf, strokesOf, WORDS } from './stage.js'
import { listOf, BASE, engrave } from './press.js'
import { follower } from './paths.js'
import { DIRECTIONS } from './light.js'
import { lap, tally } from './watch.js'
import { lists, weather, keyOf, gainOf, factsOf } from './trace.js'
import { shrunk, between, exactly, treeOf, inScript, textOf as inOrder } from './shrink.js'

const uni = value => ({ value }), WIDE = 4096
const half = { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }, exact = { ...half, type: T.FloatType }
// Light is added up in numbers of 32 bits. Some phones cannot draw into such pictures. Then 16 bits have to do, which is enough for some hundred paths.
const light32 = () => renderer().getContext().getExtension('EXT_color_buffer_float') && !window.__half ? exact : half

// ---------------------------------------------------------------- from light to paper

// Light is soft, and ink is sharp. So paths of light are followed for a part of the pixels only, one for every square of 2 by 2, say. The hidden pictures of the printer,
// which cost one ray, have all of them. Here the two sizes come together.
const TOP = 'precision highp float;in vec2 xy;uniform vec2 size;\n', FACES = `
vec3 facing(vec2 p){vec3 n=vec3(p,1.-abs(p.x)-abs(p.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}`
// Light without the color of the surface, and how much it can be wrong. A single pixel that is far lighter than all others around it is a stray spark.
const BARE = TOP + `
layout(location=0) out vec4 o;uniform highp sampler2D light,tint;uniform float paths;
vec3 bare(ivec2 p){return texelFetch(light,p,0).rgb/max(texelFetch(tint,p,0).rgb,vec3(.03));}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),last=ivec2(size)-1;vec4 L=texelFetch(light,p,0),A=texelFetch(tint,p,0);vec3 c=bare(p);float l=dot(c,vec3(.3,.59,.11)),first=0.,second=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){if(i==0&&j==0)continue;float m=dot(bare(clamp(p+ivec2(i,j),ivec2(0),last)),vec3(.3,.59,.11));if(m>first){second=first;first=m;}else second=max(second,m);}
  if(L.a<.02&&l>1.6*second+.05){c*=(1.6*second+.05)/l;}
  float a=max(dot(A.rgb,vec3(.3,.59,.11)),.03),g=dot(L.rgb,vec3(.3,.59,.11)),n=max(paths,2.);
  o=vec4(c,max(0.,A.a-g*g)/(n-1.)/(a*a)+.002*l*l/n);
}`
// Which way the surface faces and how far away it is, for the middle of every square.
const GUIDE = TOP + `
layout(location=0) out vec4 o;uniform highp sampler2D shape;${FACES}
void main(){vec4 s=texelFetch(shape,ivec2(xy*vec2(textureSize(shape,0))),0);o=vec4(facing(s.xy),s.w);}`
// #region filter
// A filter that knows what it looks at. Every pixel takes the light of its neighbors, and more of those that lie on the same surface: they face the same way and are
// equally far away. The color of the surface is taken out before, and put back at the end, so no mark gets lost. noisy says how much the light of a pixel can still
// be wrong. Where nothing is noisy, the filter does nothing. It runs five times, and each time its steps are twice as wide.
const SOFTEN = TOP + `
layout(location=0) out vec4 o;uniform highp sampler2D from,way;uniform float wide,strength;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),last=ivec2(size)-1;vec4 c=texelFetch(from,p,0),g=texelFetch(way,p,0);
  float l=dot(c.rgb,vec3(.3,.59,.11)),noisy=0.,all=0.,slope=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=clamp(p+ivec2(i,j),ivec2(0),last);noisy+=texelFetch(from,q,0).a;slope=max(slope,abs(texelFetch(way,q,0).w-g.w)*step(texelFetch(way,q,0).w,g.w*1.5));}
  noisy=sqrt(noisy/9.)*strength+1e-4;slope=min(slope,.1*g.w);
  vec3 sum=vec3(0.);float rest=0.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    ivec2 q=p+ivec2(i,j)*int(wide);if(q.x<0||q.y<0||q.x>last.x||q.y>last.y)continue;
    vec4 d=texelFetch(from,q,0),h=texelFetch(way,q,0);float k=(i==0?.375:abs(i)==1?.25:.0625)*(j==0?.375:abs(j)==1?.25:.0625);
    float w=k*pow(clamp(dot(g.xyz,h.xyz),0.,1.),48.)*exp(-abs(g.w-h.w)/(slope*wide*1.2+.004*g.w+.02)-abs(dot(d.rgb,vec3(.3,.59,.11))-l)/noisy);
    sum+=d.rgb*w;rest+=d.a*w*w;all+=w;
  }
  o=all>1e-5?vec4(sum/all,rest/(all*all)):c;
}`
// #endregion
// #region lift
// From the pixels of the light to the pixels of the print. Every pixel looks at the nine nearest squares whose light was followed, and believes those most that lie on its own surface.
const LIFT = TOP + `
layout(location=0) out vec4 o;uniform highp sampler2D from,way,shape;${FACES}
void main(){
  ivec2 few=textureSize(from,0),last=few-1,p=ivec2(gl_FragCoord.xy);vec2 at=xy*vec2(few);ivec2 m=ivec2(at);vec4 s=texelFetch(shape,p,0),sum=vec4(0.),any=vec4(0.);vec3 n=facing(s.xy);float all=0.,some=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    ivec2 q=clamp(m+ivec2(i,j),ivec2(0),last);vec2 z=(vec2(q)+.5-at);vec4 c=texelFetch(from,q,0),g=texelFetch(way,q,0);float k=exp(-1.6*dot(z,z));
    float w=k*pow(clamp(dot(g.xyz,n),0.,1.),24.)*exp(-abs(g.w-s.w)/(.03*s.w+.04));
    sum+=c*w;all+=w;any+=c*k;some+=k;
  }
  o=all>.002?sum/all:any/some;
}`
// #endregion
// #region develop
// Light has no upper end, and paper has one. Up to six tenths of white nothing changes. What is brighter comes closer and closer to white, and keeps its color.
const CURVE = `
vec3 toPaper(vec3 c){
  float m=max(max(c.r,max(c.g,c.b)),1e-6),y=m<.62?m:.62+.42*(1.-exp(-(m-.62)/.42)),white=.5*clamp((m-1.8)/10.,0.,1.);
  c*=y/m;return mix(c,vec3(y),white);
}`
// The three hidden pictures of the printer, made from finished light. soft is the light that arrives at a place, and looks is the color there. deep says how little light
// arrives: from it come the strokes in the shadows.
const DEVELOP = TOP + `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;
uniform highp sampler2D soft,looks,shape,hint,drawn,drawnHint;uniform float gain,share,flat_;
${CURVE}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec4 A=texelFetch(looks,p,0),S=texelFetch(shape,p,0),H=texelFetch(hint,p,0),E=texelFetch(soft,p,0);
  vec3 c=E.rgb*max(A.rgb,vec3(.03))*gain;float bright=max(c.r,max(c.g,c.b)),lit=dot(E.rgb,vec3(.3,.59,.11))*gain,deep=clamp(1.-1.12*lit,0.,1.);
  outColor=vec4(toPaper(c),max(A.a,.7*smoothstep(1.5,5.,bright)));outShape=S;outHint=vec4(H.r,H.g*step(-.5,H.b),deep*(H.b<0.?.2:H.b),H.a);
  if(share<1.){vec4 d=texelFetch(drawn,p,0),e=texelFetch(drawnHint,p,0);outColor=mix(d,outColor,share);outHint.b=mix(e.b,outHint.b,share);}
  if(flat_>.5){outShape=vec4(0.,0.,0.,1000.);outHint=vec4(1./255.,0.,0.,.02);}      // without anything that a pen could draw
}`
// #endregion

// What is out of focus has no lines. So the pen works twice, once with nothing to draw, and here the two are mixed: the farther a point is spread on the paper, the less of the lines. lens: half of the opening, and how
// far away everything is sharp. pixel: how much wider the view gets from one pixel to the next, one meter away.
const UNFOCUS = TOP + `
layout(location=0) out vec4 o;uniform highp sampler2D inked,plain,shape;uniform vec2 lens;uniform float pixel;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(inked,p,0),b=texelFetch(plain,p,0);float z=texelFetch(shape,p,0).w,wide=2.*lens.x*abs(1./z-1./lens.y)/pixel*600./size.y;o=mix(a,b,smoothstep(1.5,5.,wide));}`

let filters
const plate = names => ({ size: uni(new T.Vector2()), ...Object.fromEntries(names.split(' ').map(n => [n, uni(null)])) })
const passesOf = () => filters ??= {
  bare: screenPass(BARE, { ...plate('light tint'), paths: uni(1) }), guide: screenPass(GUIDE, plate('shape')),
  soften: screenPass(SOFTEN, { ...plate('from way'), wide: uni(1), strength: uni(1) }), lift: screenPass(LIFT, plate('from way shape')),
  unfocus: screenPass(UNFOCUS, { ...plate('inked plain shape'), lens: uni(new T.Vector2()), pixel: uni(1) }), copy: screenPass(COPY, { from: uni(null) }),
  develop: screenPass(DEVELOP, { ...plate('soft looks shape hint drawn drawnHint'), gain: uni(1), share: uni(1), flat_: uni(0) }),
}
let sheets = {}
const sheetsFor = (w, h, W, H) => {
  const key = [w, h, W, H].join(); if (sheets.key === key) return sheets
  for (const t of Object.values(sheets)) t.dispose?.()
  const sheet = (w, h, how = light32()) => new T.WebGLRenderTarget(w, h, how); return sheets = { key, a: sheet(w, h), b: sheet(w, h), way: sheet(w, h), full: sheet(W, H, half), get plain() { return this.p ??= sheet(W, H, half) }, get mixed() { return this.m ??= sheet(W, H, half) } }
}

// Put finished light into the buffers of the stage, and print it. maps: light (and shine) and tint (and the mean of the squares), with w by h pixels, and shape, hint and looks with W by H.
// share: how much of it is seen already, over the drawn picture. filter: how strong the filter is, 0 for none.
export function develop(stage, canvas, maps, { w, h, W = w, H = h, gain = 1, paths = 1, share = 1, filter = 1, lens = [0, 1], press = stage.sheet }) {
  lap('light'); const B = buffers(W, H), P = passesOf(), F = sheetsFor(w, h, W, H), size = [w, h], S = stage.passes, q = [1 / B.a.width, 1 / B.a.height], gl = renderer()
  if (gl.domElement.width !== W || gl.domElement.height !== H) gl.setSize(W, H, false)
  pass(P.bare, F.a, { size, light: maps.light, tint: maps.tint, paths }); pass(P.guide, F.way, { size, shape: maps.shape })
  let [from, to] = [F.a, F.b]
  if (filter > 0) for (const wide of [1, 2, 4, 8, 16]) { pass(P.soften, to, { size, from: from.texture, way: F.way.texture, wide, strength: 2.6 * filter }); [from, to] = [to, from] }
  if (w !== W || h !== H) { pass(P.lift, F.full, { size: [W, H], from: from.texture, way: F.way.texture, shape: maps.shape }); from = F.full }
  const blurred = lens[0] > 0 && share > .5, print = flat_ => pass(P.develop, B.main, { size: [W, H], soft: from.texture, looks: maps.looks, shape: maps.shape, hint: maps.hint, gain, share, flat_, drawn: maps.drawn ?? null, drawnHint: maps.drawnHint ?? null })
  print(blurred ? 1 : 0)
  const [colors] = B.main.texture, [spread] = stage.settings.without.includes('shine') ? [0] : stage.settings.shine
  pass(S.bright, B.a, { colors, texel: [1 / W, 1 / H], amount: Math.min(1, spread) })
  for (const k of [1, 2.2].map(k => k * Math.max(1, spread))) { pass(S.blur, B.b, { colors: B.a.texture, dir: [q[0] * k, 0] }); pass(S.blur, B.a, { colors: B.b.texture, dir: [0, q[1] * k] }) }
  gl.setRenderTarget(B.shafts); gl.setClearColor(0, 0); gl.clear(true, false, false)              // the beams are in the light already
  stage.drawn = { w: W, h: H, B, tall: tallOf(W, H) }; stage.traced = true
  lap('lines'); stage.outline(press)
  if (blurred) {
    pass(P.copy, F.plain, { from: B.print.texture }); print(0); stage.outline(press)
    pass(P.unfocus, F.mixed, { size: [W, H], inked: B.print.texture, plain: F.plain.texture, shape: maps.shape, lens, pixel: 2 * Math.tan(stage.camera.fov * Math.PI / 360) / H }); pass(P.copy, B.print, { from: F.mixed.texture })
  }
  lap('print'); stage.put(canvas, engrave(press), press)
  stage.traced = false; lap('page')
}
// The lens of an exposure in numbers: half of its opening, and how far away everything is sharp. focus is a number of meters or the name of a part. Without it, the middle of the picture is sharp.
export function lensOf(stage, { open = 0, focus } = {}) {
  const look = stage.seen?.look ?? stage.settings.look, p = stage.camera.position, z = stage.camera.matrixWorld.elements.slice(8, 11), m = typeof focus === 'string' ? stage.graph?.find(focus)[0]?.matrix : null, at = m ? [m[12], m[13], m[14]] : look
  return [open / 2, typeof focus === 'number' ? focus : Math.max(.1, -(at[0] - p.x) * z[0] - (at[1] - p.y) * z[1] - (at[2] - p.z) * z[2])]
}

// Pictures that were computed elsewhere (test/trace.mjs), as textures. Their first row is the highest one.
export const textureOf = (list, w, h) => { const flip = new Float32Array(4 * w * h); for (let y = 0; y < h; y++) flip.set(list.subarray(4 * w * y, 4 * w * (y + 1)), 4 * w * (h - 1 - y)); const t = new T.DataTexture(flip, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t }

// ---------------------------------------------------------------- the card follows the light

// #region search
// The first triangle on the way. The boxes stand in a list (trace.js, jumps), and the ray walks through it from the first line to the last. If it misses the box of a line,
// it jumps over everything that lies in there. In a leaf there is a copy, or there are a few triangles. A copy has a list of its own: the ray goes into the grid of
// its shape, walks through that list, and comes back to the line where it left. So nothing has to be remembered but numbers of lines.
// sure: if something stands nearer than that, and no light comes through it, it does not matter what it is. For a ray that only asks whether a lamp can be seen.
const SEARCH = `
vec4 rowOf(highp sampler2D map,int i){return texelFetch(map,ivec2(i&${WIDE - 1},i>>${Math.log2(WIDE)}),0);}
uvec4 lineAt(int i){return texelFetch(linesMap,ivec2(i&${WIDE - 1},i>>${Math.log2(WIDE)}),0);}
vec4 triAt(int i){return rowOf(trisMap,i);}
vec4 cornerAt(int i){return rowOf(cornersMap,i);}
vec4 copyAt(int i){return rowOf(copiesMap,i);}
vec4 lampAt(int i){return rowOf(lampsMap,i);}
`, NEAREST = `
vec3 oneBy(vec3 d){return 1./vec3(abs(d.x)<1e-12?1e-12:d.x,abs(d.y)<1e-12?1e-12:d.y,abs(d.z)<1e-12?1e-12:d.z);}
int listOf(vec3 d){return (d.x<0.?1:0)+(d.y<0.?2:0)+(d.z<0.?4:0);}      // there are eight lists, one for each combination of directions
Hit nearest(vec3 o,vec3 d,float reach,float sure){
  Hit h;h.t=reach;h.tri=-1;h.copy=-1;h.u=h.v=0.;h.sheer=false;
  vec3 D=d*gridTo,I=oneBy(D),O=(o-gridFrom)*gridTo+2.,P=O*I,outI=I,outP=P;      // the ray in steps of the grid that lies around the world
  int line=listOf(D)*gridLines,outEnd=line+gridLines,end=outEnd,back=0,copy=-1,tri=0;bool sheer=false;
  for(int guard=0;guard<4096;guard++){
    uvec4 L=uvec4(0u);bool in_=false;
    while(line<end){                                          // walk on until the ray is inside of a box that holds something
      L=lineAt(line);
      vec3 a=vec3(L.x&65535u,L.x>>16,L.y&65535u)*I-P,b=vec3(L.y>>16,L.z&65535u,L.z>>16)*I-P;      // where it meets the three near sides of the box, and the three far ones
      bool leaf=L.w>=0x80000000u;in_=max(max(a.x,a.y),max(a.z,0.))<=min(min(b.x,b.y),min(b.z,h.t))*1.0000004;
      line+=in_||leaf?1:1+int(L.w);in_=in_&&leaf;if(in_)break;
    }
    if(!in_){                                                 // the end of a list: back from the copy into the world
      if(copy<0)break;
      copy=-1;line=back;end=outEnd;I=outI;P=outP;continue;
    }
    int first=int(L.w&0xfffffffu);
    if(copy<0){                                               // a copy: go into the grid of its shape, and walk through its list
      copy=first;back=line;vec4 a=rowOf(doorsMap,copy*4),b=rowOf(doorsMap,copy*4+1),c=rowOf(doorsMap,copy*4+2),e=rowOf(doorsMap,copy*4+3);
      //@ sheer e.z
      O=vec3(dot(a.xyz,o)+a.w,dot(b.xyz,o)+b.w,dot(c.xyz,o)+c.w);D=vec3(dot(a.xyz,d),dot(b.xyz,d),dot(c.xyz,d));I=oneBy(D);P=O*I;
      line=int(e.x)+listOf(D)*int(e.y);end=line+int(e.y);sheer=e.z>.5;tri=int(e.w);continue;
    }
    first+=tri;int many=int(L.w>>28)&7;
    for(int i=first;i<first+many;i++){                        // three numbers answer whether a ray meets a triangle, and where (Moeller and Trumbore 1997)
      //MET
      vec4 A=rowOf(sidesMap,i*3),B=rowOf(sidesMap,i*3+1),C=rowOf(sidesMap,i*3+2);vec3 p=cross(D,C.xyz);float det=dot(B.xyz,p);if(det==0.)continue;
      vec3 s=O-A.xyz;float u=dot(s,p)/det;if(u<0.||u>1.)continue;
      vec3 q=cross(s,B.xyz);float v=dot(D,q)/det;if(v<0.||u+v>1.)continue;
      float t=dot(C.xyz,q)/det;if(t>2e-5&&t<h.t){h.t=t;h.u=u;h.v=v;h.tri=i;h.copy=copy;h.sheer=sheer;}
    }
    if(h.copy==copy&&!sheer&&h.t<sure)return h;
  }
  return h;
}
`
// #endregion

const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
#define INOUT(T) inout T
#define OUT(T) out T
#define STEPS 44
#define STOP {over=true;continue;}
#define WAX .035
vec2 here;uint path,address;
uniform highp sampler2D trisMap,cornersMap,copiesMap,lampsMap,sidesMap,doorsMap;uniform highp usampler2D linesMap;
uniform vec3 gridFrom,gridTo;uniform int gridLines;
`
const text = (sky, foliage) => HEAD + WORDS.SHARED.replace('precision highp float;', '') + `uniform float perPixel,usual[16],skyline,rise;\n${sky ? BASE.replace(/fwidth\(d\)/g, '1e-3') + DIRECTIONS + '\nfloat lum(vec3 c){return dot(c,vec3(.3,.59,.11));}\nfloat lum(float c){return c;}\n' : ''}${SEARCH}` + follower({ sky, foliage }).replace('//NEAREST', 'Hit nearest(vec3 o,vec3 d,float reach,float sure);') + NEAREST
// The two programs of a lightbox, as text: one follows a path, and one makes the hidden pictures.
// foliage: there are leaves that the card paints (.marks('crown')).
export const textOf = (sky, which = 'add', foliage = false) => text(sky, foliage) + (which === 'add' ? ADD : HIDDEN)
const leafy = known => /\bcrown\b/.test(known.says.marks)
// #region mean
// A few more paths for every pixel. The mean of the paths before and the mean of the new ones give the mean of all: each counts as much as it has paths.
const ADD = `
layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform highp sampler2D was0,was1;uniform int number,several;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);path=uint(number);address=mixed(uint(p.x)+uint(int(size.y)-1-p.y)*65537u);
  Found F=follow(vec2(p),several);float n=float(several),k=n/float(number+several);
  a=mix(texelFetch(was0,p,0),vec4(F.light,F.shine)/n,k);b=mix(texelFetch(was1,p,0),vec4(F.color,F.square)/n,k);
}`
// #endregion
// The hidden pictures. Round 0 asks for the shape and the strokes, and every later one asks once more how the place looks, somewhere else in the pixel, so that edges become smooth.
const HIDDEN = `
layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform highp sampler2D was0;uniform int number;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);path=uint(max(number-1,0));address=mixed(uint(p.x)+uint(int(size.y)-1-p.y)*65537u);b=vec4(0.);
  if(number==0){hiddenOf(vec2(p),a,b);return;}
  vec3 o,d;eyeRay(vec2(p),o,d);a=mix(texelFetch(was0,p,0),looksAt(o,d),1./float(number));
}`
const COPY = 'precision highp float;layout(location=0) out vec4 o;uniform highp sampler2D from;void main(){o=texelFetch(from,ivec2(gl_FragCoord.xy),0);}'
const MEASURE = `precision highp float;layout(location=0) out vec4 o;uniform highp sampler2D light,shape;uniform vec2 size;
void main(){                                                   // one pixel for a sixteenth of the picture: the logarithm of its light, and how much of it is no sky
  vec2 s=size/16.,more=vec2(textureSize(shape,0))/size;ivec2 q=ivec2(gl_FragCoord.xy);vec2 sum=vec2(0.);
  for(int j=0;j<16;j++)for(int i=0;i<16;i++){ivec2 p=ivec2((vec2(q)+(vec2(i,j)+.5)/16.)*s);if(texelFetch(shape,ivec2((vec2(p)+.5)*more),0).w<500.)sum+=vec2(log(.004+dot(texelFetch(light,p,0).rgb,vec3(.3,.59,.11))),1.);}
  o=vec4(sum/256.,0.,1.);
}`

const mapOf = list => {                                        // a list of numbers as a picture that nobody sees: four numbers for each pixel. The lines of the search are whole numbers
  const whole = list instanceof Uint32Array, rows = Math.max(1, Math.ceil(list.length / 4 / WIDE)), size = 4 * WIDE * rows, data = list.length === size ? list : new list.constructor(size); if (data !== list) data.set(list)
  const t = new T.DataTexture(data, WIDE, rows, whole ? T.RGBAIntegerFormat : T.RGBAFormat, whole ? T.UnsignedIntType : T.FloatType); if (whole) t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t
}
const several = (w, h, n, how = light32()) => new T.WebGLMultipleRenderTargets(w, h, n, how), single = (w, h, how = half) => new T.WebGLRenderTarget(w, h, how)
// #region fitted
// A program for every kind of scene. What the scene knows about its light (trace.js, factsOf) goes into the general program, and shrink.js takes away whatever can never happen here. So most scenes get
// programs with half of the lines, and the card has less to translate and less to keep in mind. The first hidden picture and the later ones are two programs, because they do different things.
// general: true gives all scenes the same program. The panel with the numbers of a scene has a switch for it, so that one can compare.
export const fitting = { general: false }
const translated = new Map(), fitted = new Map(), whole = new Map(); let blank
// One of the programs for a scene. number: in which round of paths, or of looks, it will be used.
export const ownProgram = (text, known, number = between(0, 1e7)) => shrunk(text, { ...known.given, uniforms: { ...known.given.uniforms, number, several: between(1, 8) } }, { once: true })
export function programsFor(sky, known, general = fitting.general) {
  const words = { add: textOf(sky, 'add', leafy(known)), looks: textOf(sky, 'hidden', leafy(known)) }, key = words.add + (general ? '' : known.key); if (!fitted.has(key)) fitted.set(key, make(words, general ? null : known)); return fitted.get(key)
}
async function make(words, known) {
  const plain = text => ({ text, once: [], work: () => ({}) }), start = performance.now(), breath = () => new Promise(done => setTimeout(done)); let made = { general: true, add: plain(words.add), looks: plain(words.looks), shape: plain(words.looks) }
  if (known) try {
    const own = async (text, number) => { await breath(); return ownProgram(text, known, number) }          // the page may draw a picture between two programs
    made = { add: await own(words.add), looks: await own(words.looks, between(1, 1e7)), shape: await own(words.looks, exactly(0)) }
  } catch (e) { console.warn(`shrink.js: ${e.message}. ${e.hint ?? ''} This scene gets the general program.`) }          // a sky of one's own may use words that shrink.js does not know
  made.took = performance.now() - start; return made
}
// Translate programs, all at once and without holding up the page. A program that was translated before is there already.
const materialsFor = async (made, U, sky) => {
  const gl = renderer(), all = [made.shape, made.looks, made.add], own = once => ({ ...Object.fromEntries(Object.entries(U).map(([k, u]) => [k, uni(u.value?.clone && !u.value.isTexture ? u.value.clone() : Array.isArray(u.value) ? [...u.value] : u.value)])), ...Object.fromEntries(['trisMap', 'cornersMap', 'copiesMap', 'lampsMap', 'sidesMap', 'doorsMap', 'linesMap', 'was0', 'was1'].map(n => [n, uni(null)])), ...Object.fromEntries(['across_', 'up_', 'sunLight', 'camX', 'camY', 'camZ', 'gridFrom', 'gridTo'].map(n => [n, uni(new T.Vector3())])), ...Object.fromEntries(['airing', 'airTint', 'wetting'].map(n => [n, uni(new T.Vector4())])), ...Object.fromEntries(['tanHalf', 'size', 'lensing'].map(n => [n, uni(new T.Vector2())])), ...Object.fromEntries(['sunWide', 'skyLight', 'cut', 'lampCount', 'turnsMost', 'number', 'several', 'gridLines', 'rivers'].map(n => [n, uni(0)])), ...sky ? { ofSky: uni([]) } : {}, ...Object.fromEntries(once.map(o => [o.n, uni({ vec2: () => new T.Vector2(), vec3: () => new T.Vector3(), vec4: () => new T.Vector4() }[o.t]?.() ?? 0)])) })
  const fresh = [...new Set(all.map(m => m.text))].filter(t => !translated.has(t)); if (fresh.length) {
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), materials = fresh.map(t => screenPass(t, own(all.find(m => m.text === t).once))); blank ??= threeCorners(); for (const m of materials) scene.add(new T.Mesh(blank, m))
    const ready = gl.compileAsync(scene, camera); fresh.forEach((t, i) => translated.set(t, ready.then(() => materials[i])))
  }
  const [add, looks, shape] = await Promise.all([made.add, made.looks, made.shape].map(m => translated.get(m.text))); return { add, looks, shape }
}
// #endregion

// #region lightbox
// The picture of one scene, held still. step() goes on for a few milliseconds, and develop() shows what there is.
export class Lightbox {
  // how: what an exposure says (trace.js). The stage has just drawn the scene, and its camera stands where it should.
  constructor(stage, how) { this.stage = stage; this.how = how; this.number = this.looked = this.at = 0; this.pixels = 1500; this.spent = this.portions = 0; this.sent = []; this.news = 1e3; this.ready = this.prepare() }
  async prepare() {
    // Whoever lives in a table (chapter 20) has its place only in the rows that the card gets. The lists are made from the copies, so they get it back.
    for (const T of this.stage.session?.tables ?? []) for (const { all } of T.leaves) for (const node of all) {
      const mesh = node.slot && this.stage.meshes.get(node.slot[0]); if (!mesh) continue; const { iA, iB, iC, iData } = mesh.geometry.attributes, o = 4 * node.slot[1]
      ;[iA, iB, iC].forEach((row, k) => { for (let c = 0; c < 4; c++) node.matrix[4 * c + k] = row.array[o + c] }); node.paint.glow = iData.array[o + 2]
    }
    const { stage, how } = this, { settings: s, graph } = stage, sky = stage.mine.sky, L = this.lists = lists(graph, s, { made: how.made, lamps: how.light.lamps, grown: stage.planted?.thicket, others: stage.others, eye: stage.camera.position.toArray(), regions: s.regions && { palettes: stage.palettes, at: stage.regionAt } })
    this.sky = weather(s, L.palette, how.light); this.known = factsOf(L, { ...Object.fromEntries(Object.keys(stage.U).map(k => [k, 0])), ...this.sky, lampCount: L.count.lamps, turnsMost: how.bounces, lensing: lensOf(stage, how.lens) })
    const words = this.words = await programsFor(sky, this.known), start = performance.now(), fresh = words.translated === undefined
    this.made = await materialsFor(words, stage.U, sky); if (fresh) words.translated = performance.now() - start      // the card may need some seconds to translate a program. The page goes on meanwhile
    if (this.gone) return
    this.maps = { trisMap: mapOf(L.tris), cornersMap: mapOf(L.corners), copiesMap: mapOf(L.copies), lampsMap: mapOf(L.lamps), sidesMap: mapOf(L.sides), doorsMap: mapOf(L.doors), linesMap: mapOf(L.lines) }
    this.on = true
  }
  // Begin again: another camera, or another size. The print has W by H pixels, and paths of light are followed for w by h.
  begin(W, H, w = W, h = H) {
    const { stage } = this, c = stage.camera, m = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360), X = m.slice(0, 3), Y = m.slice(4, 7), Z = m.slice(8, 11)
    if ([w, h, W, H].join() !== this.sizes) {
      this.free(); this.sizes = [w, h, W, H].join(); Object.assign(this, { w, h, W, H })
      this.now = several(w, h, 2); this.next = several(w, h, 2); this.hidden = several(W, H, 2); this.looks = single(W, H); this.looksNext = single(W, H); this.drawn = [single(W, H), single(W, H)]
    }
    const copy = this.copy ??= screenPass(COPY, { from: uni(null) }); stage.drawn.B.main.texture.forEach((t, i) => i !== 1 && pass(copy, this.drawn[i / 2], { from: t }))
    const lens = this.lens = lensOf(stage, this.how.lens), U = stage.U
    this.same = { ...Object.fromEntries(Object.entries(U).map(([k, u]) => [k, u.value])), ...strokesOf(this.press, W, H), ...this.maps, ...this.sky, camX: X, camY: Y, camZ: Z, tanHalf: [th * W / H, th], lensing: lens, gridFrom: this.lists.grid.from, gridTo: this.lists.grid.to, gridLines: this.lists.grid.lines, cut: this.how.cut ?? 12, lampCount: this.lists.count.lamps, turnsMost: this.how.bounces, eye: c.position.toArray(), ...stage.mine.sky ? { ofSky: listOf(stage.mine.sky.numbers, { values: stage.graph.values, t: stage.time }) } : {} }
    this.apply()
    this.number = this.looked = this.at = 0; this.looksMost = 1 + (lens[0] > 0 ? 64 : 12); this.spent = this.followed = this.lit = 0; this.warm = this.steady = false; this.started = performance.now(); this.forget(); this.gain = this.measured = 0
  }
  get press() { return this.how.press ?? this.stage.sheet }
  // Another press may ask for other tones, and for another distance between its strokes. Then the first hidden picture is made anew. The light stays as it is.
  strokes() {
    const now = strokesOf(this.press, this.W, this.H), { gap, usual } = this.same; if (!this.looked || now.gap === gap && now.usual.join() === usual.join()) return
    Object.assign(this.same, now); this.apply(); pass(this.made.shape, this.hidden, { was0: this.looks.texture, number: 0 })
  }
  // The values of one of the programs. The next pixel is farther away for the light than for the print. What is the same for the whole picture is worked out here, once (shrink.js).
  valuesOf(name) {
    const size = name === 'add' ? [this.w, this.h] : [this.W, this.H], px = 2 * this.same.tanHalf[1] / size[1], all = { ...this.same, size, perPixel: px, across_: this.same.camX.map(v => v * px), up_: this.same.camY.map(v => v * px) }
    return Object.assign(all, this.words[name].work({ ...Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v?.toArray ? v.toArray() : v])), ...this.plain }))
  }
  // The lists as they are, for those who read them without a card.
  get plain() { const L = this.lists; return Object.fromEntries(Object.entries({ trisMap: L.tris, cornersMap: L.corners, copiesMap: L.copies, lampsMap: L.lamps, sidesMap: L.sides, doorsMap: L.doors, linesMap: L.lines }).map(([k, data]) => [k, { data, wide: WIDE, reads: 0 }])) }
  // Two pictures of the same kind share one program, and each brings its own values.
  apply() {
    for (const [name, m] of Object.entries(this.made)) {
      const all = this.valuesOf(name)
      for (const k in all) { const u = m.uniforms[k], v = all[k]; if (!u) continue; if (Array.isArray(v) && u.value?.set && !Array.isArray(u.value)) u.value.set(...v); else u.value = v }
      m.owner = this
    }
  }
  // Give the card work in portions, each as large as it can do in about ms milliseconds. A fence tells when a portion is finished. Some browsers pass this news on only with their next picture,
  // and a card that waits for the next portion does nothing. So there is always one on its way that the card has not begun yet. Returns whether a round of paths has been completed.
  step(ms = 11) {
    const g = renderer().getContext(); if (!this.on || !this.w) return false
    this.wish = ms; this.answers(); const p = this.pace
    if (!this.sent.length && this.portions) { p.work *= 1.05; this.pixels = Math.min(1.7 * this.pixels, p.time ? 1.5 * ms * p.work / p.time : 1e9) }          // the card had nothing to do, so it can carry more
    if (Object.values(this.made).some(m => m.owner !== this)) this.apply()
    const before = this.number
    while (this.sent.length < (this.news > 6 ? 3 : 2) && !this.done) {
      lap('light'); this.pixels = Math.max(256, Math.min(16 * this.w * this.h, this.pixels)); let left = this.pixels; this.mixed = false
      do left -= this.piece(left); while (left > this.pixels / 4 && this.at === 0 && !this.done)
      const work = this.pixels - left, paths = this.mixed ? 0 : work; if (paths) tally('paths', paths)          // a portion with looks in it says nothing about the speed of the paths
      this.sent.push({ fence: g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), at: performance.now(), work, paths }); g.flush(); this.portions++
    }
    this.watch(); lap('page'); return this.number > before
  }
  // Which portions has the card finished? The time from one answer to the next is what they have taken. Only if the card had nothing else to do, the way of the order and of the answer is in it as well.
  answers() {
    const g = renderer().getContext(), done = []; while (this.sent.length && g.clientWaitSync(this.sent[0].fence, 0, 0) !== g.TIMEOUT_EXPIRED) { g.deleteSync(this.sent[0].fence); done.push(this.sent.shift()) }
    if (!done.length) return; const sum = k => done.reduce((n, q) => n + q[k], 0), [{ at }] = done, now = performance.now(), alone = at >= this.answered, took = now - Math.max(at, this.answered), sure = !alone || took > 3 * this.wish
    this.answered = now; this.spent += took; if (alone) this.news = Math.min(this.news, took)
    const warm = this.warm, paths = done.every(q => q.paths) ? sum('paths') : 0; this.warm ||= done.some(q => q.paths); if (!warm && this.warm || document.hidden) return          // some cards translate a program only when it is used for the first time
    if (paths && (sure || !this.steady)) { if (sure && !this.steady) { this.steady = true; this.followed = this.lit = 0 } this.followed += paths; this.lit += took }
    if (sure) { const p = this.pace; p.work = .8 * p.work + sum('work'); p.time = .8 * p.time + took; this.pixels *= Math.min(1.4, Math.max(.5, this.wish * p.work / Math.max(p.time, 1) / this.pixels)) }
  }
  // Ask every few milliseconds. If it were asked only once for each picture of the page, a fast card would look as slow as the screen.
  watch() { if (this.watching) return; this.watching = setTimeout(() => { this.watching = 0; if (!this.sent.length) return; this.answers(); this.watch() }, 1) }
  forget() { const g = renderer().getContext(); for (const { fence } of this.sent) g.deleteSync(fence); this.sent = []; this.answered = 0; this.pace = { work: 0, time: 0 } }
  // One pass over a part of the picture, or all of it. First come the hidden pictures, then paths of light. In between, there is one more look at every place, until its edges are smooth.
  // most: how many paths the card may follow. Returns how many it was. A look costs about a third of a path.
  piece(paths) {
    // Whoever is in the middle of a hidden picture has to finish it first. Otherwise the lowest strip of the next round would count as lit without having seen any light.
    const hidden = this.at > 0 ? this.looking : this.looked < 2 || this.looked < this.looksMost && this.looked <= this.number, { w, h } = hidden ? { w: this.W, h: this.H } : this
    this.looking = hidden; if (hidden) this.mixed = true
    const { several } = this, x = this.at % w, y = Math.floor(this.at / w), most = hidden ? 3 * paths : paths / several
    // A strip of whole rows, or a piece of one row.
    const high = x === 0 && most >= w ? Math.min(h - y, Math.floor(most / w)) : 1, wide = high > 1 || most >= w && x === 0 ? w : Math.min(w - x, Math.max(16, Math.floor(most)))
    const target = !hidden ? this.next : this.looked === 0 ? this.hidden : this.looksNext
    target.scissor.set(x, y, wide, high); target.scissorTest = true
    if (hidden) pass(this.looked === 0 ? this.made.shape : this.made.looks, target, { was0: this.looks.texture, number: this.looked }); else pass(this.made.add, target, { was0: this.now.texture[0], was1: this.now.texture[1], number: this.number, several })
    target.scissorTest = false; this.at += wide * high
    if (this.at >= w * h) {
      this.at = 0; this.looking = false
      if (!hidden) { this.number += several; [this.now, this.next] = [this.next, this.now] } else { if (this.looked) [this.looks, this.looksNext] = [this.looksNext, this.looks]; this.looked++ }
    }
    return hidden ? wide * high / 3 : wide * high * several
  }
  // How many paths each pixel gets in one drawing. The first ones come one by one, so that there is something to see. Later there are eight, because a card is busier then: whoever has finished a path begins with the next.
  get several() { const n = this.number; return Math.max(1, Math.min(this.how.paths - n, n < 2 ? 1 : n < 4 ? 2 : n < 8 ? 4 : 8)) }
  // The mean of the light, on the processor: 16 numbers are read back.
  measure() {
    const gl = renderer(), m = this.meter ??= screenPass(MEASURE, { light: uni(null), shape: uni(null), size: uni(new T.Vector2()) }), t = this.small ??= new T.WebGLRenderTarget(16, 16, light32()), few = t.texture.type === T.HalfFloatType, raw = few ? new Uint16Array(1024) : new Float32Array(1024)
    pass(m, t, { light: this.now.texture[0], shape: this.hidden.texture[0], size: [this.w, this.h] }); gl.readRenderTargetPixels(t, 0, 0, 16, 16, raw); const out = few ? Array.from(raw, T.DataUtils.fromHalfFloat) : raw
    let sum = 0, n = 0; for (let i = 0; i < 1024; i += 4) { sum += out[i]; n += out[i + 1] }
    return gainOf(n > .5 ? Math.exp(sum / n) : .3, keyOf(this.lists.palette), 1 - n / 256) * 2 ** (this.how.stops ?? 0)
  }
  develop(canvas, share = 1) {
    if (!this.number) return
    if (this.how.gain) this.gain = this.how.gain; else if (!this.gain || this.number < 16 || this.number >= 2 * this.measured) { this.gain = this.measure(); this.measured = this.number }      // all pictures of a film have the gain of the first one
    const [light, tint] = this.now.texture, [shape, hint] = this.hidden.texture, { w, h, W, H } = this
    develop(this.stage, canvas, { light, tint, shape, hint, looks: this.looks.texture, drawn: this.drawn[0].texture, drawnHint: this.drawn[1].texture }, { w, h, W, H, gain: this.gain * 2 ** (Stage.brighter ?? 0), paths: this.number, share, filter: this.how.filter ?? 1, lens: this.lens, press: this.press })
  }
  get done() { return this.number >= this.how.paths }
  // #region about
  // What there is to know about this picture, as plain data, for the panel with the numbers of a scene (stats.js). One line of the text is one statement, in both programs.
  about() {
    const { known, words, lists: L, how, stage } = this, key = textOf(stage.mine.sky, 'add', leafy(known)), size = t => ({ lines: t.split('\n').length, letters: t.length }); if (!whole.has(key)) try { whole.set(key, size(inOrder(treeOf(key)))) } catch { whole.set(key, size(key)) }
    return {
      paths: this.number, of: how.paths, light: [this.w, this.h], print: [this.W, this.H], seconds: this.spent / 1000, speed: this.lit > 200 ? 1000 * this.followed / this.lit : 0, piece: Math.round(this.pixels), queue: this.news > 6 ? 3 : 2, news: this.news < 1e3 ? this.news : 0, general: !!words.general,
      whole: whole.get(key), program: words.general ? whole.get(key) : size(words.add.text), once: words.add.once.length, made: words.general ? 0 : words.took, translated: renderer().getContext().getExtension('KHR_parallel_shader_compile') ? words.translated : null, says: known.says,
      lists: { triangles: L.count.tris, copies: L.count.copies, boxes: L.count.lines, lamps: L.count.lamps, bytes: ['tris', 'corners', 'copies', 'lamps', 'sides', 'doors', 'lines'].reduce((n, k) => n + L[k].byteLength, 0) },
    }
  }
  // How often does a path read from the lists? The program of this scene is written down as JavaScript, follows some paths of this picture on the processor, and counts. A card reads just as often.
  reads(paths = 100) {
    const { w, h } = this, own = this.words.add, none = { data: new Float32Array(4 * w * h), wide: w }, plain = this.plain, V = { ...this.valuesOf('add'), ...plain, was0: none, was1: none, number: 0, several: 1 }, machine = (own.machine ??= inScript(treeOf(own.text)))(V)
    for (let i = 0; i < paths; i++) machine.draw(Math.floor(i * .7548777 % 1 * w), Math.floor(i * .5698403 % 1 * h), i)
    const n = (...names) => names.reduce((sum, k) => sum + plain[k].reads, 0) / paths; return { boxes: n('linesMap'), copies: n('copiesMap', 'doorsMap'), triangles: n('trisMap', 'sidesMap'), corners: n('cornersMap'), lamps: n('lampsMap'), all: n(...Object.keys(plain)) }
  }
  // #endregion
  // One of the pictures, four numbers for every pixel, for tests: light and tint, shape, hint and looks, and drawnHint, which is the hint of the drawn picture.
  numbers(name = 'light') {
    const few = name === 'light' || name === 'tint', [w, h] = few ? [this.w, this.h] : [this.W, this.H], from = { light: this.now?.texture[0], tint: this.now?.texture[1], shape: this.hidden?.texture[0], hint: this.hidden?.texture[1], looks: this.looks?.texture, drawnHint: this.drawn?.[1].texture }[name]
    const copy = new T.WebGLRenderTarget(w, h, light32()), half_ = copy.texture.type === T.HalfFloatType, raw = half_ ? new Uint16Array(4 * w * h) : new Float32Array(4 * w * h); pass(this.copy, copy, { from }); renderer().readRenderTargetPixels(copy, 0, 0, w, h, raw); copy.dispose(); return half_ ? Array.from(raw, T.DataUtils.fromHalfFloat) : raw
  }
  free() { for (const t of [this.now, this.next, this.hidden, this.looks, this.looksNext, ...this.drawn ?? []]) t?.dispose() }
  dispose() { this.gone = true; this.forget(); clearTimeout(this.watching); this.free(); for (const t of Object.values(this.maps ?? {})) t.dispose(); this.small?.dispose() }
}
// #endregion

// One picture of a film, followed to its end. The stage has its time and its camera already. go() says whether the picture is still wanted.
// Returns its gain, so that the next picture can have the same.
export async function exposed(stage, canvas, how, W, H, go = () => true) {
  const box = new Lightbox(stage, how), next = () => new Promise(done => requestAnimationFrame(done))
  try {
    stage.done = -1e9; stage.draw(document.createElement('canvas'), W, H); await box.ready; box.begin(W, H, Math.round(W / how.every), Math.round(H / how.every))
    while (!box.done) { if (!go()) return null; box.step(24); await next() }
    box.develop(canvas); return box.gain
  } finally { box.dispose() }
}

// ---------------------------------------------------------------- a picture on the page

// #region darkroom
// When did the reader last do something? As long as nobody touches the page, the card may get larger portions: they cost less, and nobody notices that the page would answer a little later.
let touched = -1e9; if (typeof addEventListener === 'function') for (const n of ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchmove']) addEventListener(n, () => { touched = performance.now() }, { passive: true, capture: true })
// The darkroom looks after one picture of the page. It begins with the drawn picture, follows the light a little further with every frame of the page,
// and lets the finished light come through, until all paths have been followed. Whoever turns the picture sees the drawn one meanwhile.
export class Darkroom {
  // tell(words) writes the line in the corner of the picture. fail() is called when the card cannot do it. most is the largest number of pixels for which light is followed.
  constructor({ stage, canvas, how, tell = () => {}, fail = () => {}, most = 3e5, calm = false }) { Object.assign(this, { stage, canvas, how, tell, fail, most, calm }); this.box = new Lightbox(stage, how); this.share = 0; this.shown = -1; this.last = performance.now(); this.box.ready.catch(e => { this.fault = e; console.error(e) }) }
  // Returns whether there is something left to do.
  frame(w, h, stale = false) {
    // Light is followed for one square of n by n pixels. n is a whole number, because the noise of the light would show a grid otherwise.
    const now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000), { stage, box, canvas } = this, every = this.how.every ?? 2, least = Math.sqrt(w * h / this.most), n_ = least > every ? Math.ceil(least - .01) : every, whole = Number.isInteger(n_) ? n_ : 2, W = Math.round(w / whole) * whole, H = Math.round(h / whole) * whole
    this.last = now
    const o = stage.orbit, e = stage.eyes, seen = [W, H, ...e ? [e.from, e.look, e.lens] : [o.turn, o.tilt, o.zoom]].join()
    if (seen !== this.seen) { this.seen = seen; this.moved = now; this.set = false; this.share = 0; this.shown = -1; stage.done = -1e9; stage.draw(canvas, W, H); this.tell('the drawn picture'); return true }
    if (this.fault) { if (this.fault !== 'told') { this.tell('this card cannot follow the light'); this.fail(); this.fault = 'told' } return false }
    if (!box.on) { this.tell('the card is reading the program …'); return true }
    if (!this.set) { if (now - this.moved < 260) return true; box.begin(W, H, Math.round(W / n_), Math.round(H / n_)); this.set = true }
    if (stale) box.strokes()
    if (!box.done) box.step(now - touched > 1200 ? 24 : 9)
    const n = box.number, coming = n >= Math.min(2, this.how.paths) && this.share < 1, seconds = Math.round((now - box.started) / 1000)
    if (coming) this.share = Math.min(1, this.share + dt / 1.8)
    // Developing costs something too. While the light comes through it is done often, and later only now and then.
    const due = stale || coming && now - this.developed > 70 || n !== this.shown && (now - (this.developed ?? 0) > Math.min(4000, 250 + 40 * n) || box.done)
    if (n && (this.share > 0 || stale) && due) { box.develop(canvas, this.smooth(this.share)); this.shown = n; this.developed = performance.now() }
    this.developed ??= 0
    if (!n && seconds > 45) { this.fault = 'told'; this.tell('this would take this card very long'); this.fail(); return false }
    this.tell(box.done ? `${n} paths, in ${seconds} s` : n ? `${n} of ${this.how.paths} paths, ${seconds} s` : 'the first path …')
    return !box.done || this.share < 1 || this.shown !== n
  }
  smooth(t) { return t * t * (3 - 2 * t) }
  dispose() { this.box.dispose() }
}
// #endregion
