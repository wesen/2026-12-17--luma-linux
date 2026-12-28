// The breath of the shell, as one sees it: its holes light up from below to above, pale specks stream out of them, go around the shell to the lee side, and are carried away by the wind.
// Where they come down they lie and glow for a while. Nobody remembers where one of them is: its place follows from the time, so the card works out all of them, and the processor none.
// The way of a speck is written once, in words that mean the same in JavaScript and on the card. So a test can go along with it, and so do we, once, to find out where each of them comes down.
import * as T from '../vendor/three.module.min.js'
import { random } from './core.js'
import { WORDS } from './stage.js'
import { holes, skinAt, ledge, axis, angleOf, turnAt, SPIRAL } from './whorl.js'
import { NEVER } from './breath.js'
import { hold, TAU } from './earth.js'

// #region mouths
// All openings of the shell: where each is, which way it looks, and how large it is. The spring comes out of the largest one, and so does a good part of the breath.
const MOUTH = turnAt(145, 1)
export const mouths = [...holes.map(({ t, high, size }) => {
  const low = t < 1 ? 6.5 : ledge(t - 1), tall = ledge(t) - low; let a = 0, b = .7; for (let k = 0; k < 20; k++) { const v = (a + b) / 2; if (skinAt(t, v).at[1] < low + tall * high) a = v; else b = v }          // at which place of the wall lies the middle of the hole?
  return { t, size, at: skinAt(t, a, .1 * size).at, turn: angleOf(t), share: size * size }
}), { t: MOUTH, size: 3.4, at: skinAt(MOUTH, .33, -.6).at, turn: angleOf(MOUTH), share: 17, spring: true }]
// So many seconds after the tone has begun, the breath comes out of this hole: first below, and at the crown last.
export const lateOf = t => 1.2 + 6.5 * hold(t / SPIRAL.turns)
// #endregion

// ---------------------------------------------------------------- the way of a speck

// #region way
// px, py, pz: the hole. a: which way it looks. r0: how far it is from the axis of the shell. l0 to l3: four numbers of luck. age: seconds since the speck has left. W: how fast the wind is, and G: where it goes.
// First it shoots out. Then it follows the wall around the shell until it is in the lee, and from there the wind has it: farther and farther, wider and wider, and down.
export const WAY = `
  float d = G - a; d = d - 6.2831853 * floor(d / 6.2831853 + .5);
  float turning = 1.2 + abs(d) * r0 / 9.; float e = min(1., age / turning); e = e * e * (3. - 2. * e);
  float b = a + d * e * .94;
  float jet = 1. - exp(-age * .75);
  float r = r0 + 1. + jet * (2.2 + 7. * l1) + 5. * e * l0;
  float gone = max(0., age - turning * .6);
  float far = W * (.72 + .5 * l2) * gone * gone / (gone + 2.2);
  float curls = min(1., gone * .16);
  float side = (l0 - .5) * (.55 * far + 5. * jet) + (1.2 * jet + 1.5 * curls) * sin(age * .62 + 17. * l3) + 1.1 * curls * sin(age * 1.7 + 29. * l2);
  float ox = px - r0 * sin(a); float oz = pz - r0 * cos(a);
  float x = ox + r * sin(b) + far * sin(G) + side * cos(G);
  float z = oz + r * cos(b) + far * cos(G) - side * sin(G);
  float fall = max(0., age - 2.5);
  float y = py + jet * (3.4 * l3 - .4) + 1.3 * jet * sin(age * .8 + 23. * l1) + .8 * curls * sin(age * 1.45 + 31. * l0) - (.35 + 1.75 * l1 * l1) * fall * fall / (fall + 3.);`
// The same way in JavaScript.
export const wayOf = new Function('sin', 'cos', 'exp', 'floor', 'abs', 'max', 'min', `return (px, py, pz, a, r0, l0, l1, l2, l3, age, W, G) => {${WAY.replace(/float /g, 'let ')}
  return [x, y, z] }`)(Math.sin, Math.cos, Math.exp, Math.floor, Math.abs, Math.max, Math.min)
// #endregion

// ---------------------------------------------------------------- what the card gets

// How many there are: specks of the plume, lines of the stream, specks that lie on the ground and that fly by around the visitor. LONG: into how many pieces a line is cut.
export const MANY = { specks: 3600, lines: 260, fallen: 800, passing: 420 }
const LONG = 11
export const OVER = 104          // so many seconds after the tone, the last speck has gone out

// #region rows
// Out of every hole come a few streams, and each of them has luck of its own: how far to the side it goes, how fast, and how it sinks. The specks of a stream hold together, so one sees threads and no fog.
// Every speck and every line: its hole, four numbers of luck, when it leaves, and after how many seconds it comes down (99: we have not asked yet, see landing). level: how high the water stands in the numbers of the shell.
export function specks(breath, { seed = 1, level = 0, many = MANY } = {}) {
  const rng = random('plume' + seed), W = Math.max(.8, breath.wind.speed), G = Math.atan2(...breath.wind.to), near = (v, d) => hold(v + d * (rng() + rng() - 1))
  const streams = mouths.flatMap(m => Array.from({ length: m.spring ? 9 : m.size > 1.4 ? 3 : 2 }, (_, k, n) => ({ m, share: m.share / (m.spring ? 9 : m.size > 1.4 ? 3 : 2), luck: [rng(), rng(), rng(), rng()], starts: rng(0, .35 * breath.lasts), long: rng(.45, .8) * breath.lasts }))), all = streams.reduce((q, w) => q + w.share, 0), sum = []; streams.reduce((q, w, i) => sum[i] = q + w.share / all, 0)
  const rows = (n, loose) => Array.from({ length: n }, (_, k) => {
    const q = (k + rng()) / n, w = streams[Math.max(0, sum.findIndex(v => v >= q))], { m } = w, [ax, az] = axis(m.at[1]), stray = rng() < .22 ? 5 : 1, l = [near(w.luck[0], .035 * loose * stray), near(w.luck[1], .06 * loose * stray), near(w.luck[2], .10 * loose * stray), near(w.luck[3], .08 * loose * stray)], a = m.turn, turn = rng(TAU), away = Math.sqrt(rng()) * m.size * .7
    const px = m.at[0] + Math.cos(a) * Math.cos(turn) * away, py = m.at[1] - level + Math.sin(turn) * away, pz = m.at[2] - Math.sin(a) * Math.cos(turn) * away, r0 = Math.hypot(px - ax, pz - az)
    return { from: [px, py, pz, a], luck: l, r0, leaves: lateOf(m.t) + w.starts + rng() ** 1.2 * w.long, ends: 99 }
  })
  return { W, G, list: rows(many.specks, 1), lines: rows(many.lines, .6) }
}
// After how many seconds does it touch the ground? In steps of two seconds, and then more exactly. 99: it goes out before.
export function landing({ from: [px, py, pz, a], luck: [l0, l1, l2, l3], r0 }, W, G, height) {
  const over = age => { const [x, y, z] = wayOf(px, py, pz, a, r0, l0, l1, l2, l3, age, W, G); return y - Math.max(0, height(x, z)) - .05 }
  for (let age = 4; age < 70; age += 2) if (over(age) < 0) { let lo = age - 2, hi = age; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (over(m) < 0) hi = m; else lo = m } return hi }
  return 99
}
// #endregion

// ---------------------------------------------------------------- the programs

// A copy has 12 numbers. from: where it begins, and which way its hole looks. luck. more: how far the hole is from the axis, when it leaves, when it comes down, and what it is:
// 0 a speck of the plume, 1 one that lies on the ground near the visitor, 2 one that flies by near him, 3 the light in a hole.
const HEAD = `in vec2 corner;in vec4 from,luck,more;
uniform float time,perPixel,W,G,gone_,calm_,ahead_,foot_,lasts_;uniform vec3 eye;uniform vec2 wind_;uniform highp sampler2D heights;uniform vec4 sheet;
uniform vec3 c_foam,c_light,c_flower,c_sun,c_sky,c_mint;
out vec2 vAt;out vec3 vP;flat out vec4 vTint;flat out vec2 vGlow;
float dark(){return 1.-smoothstep(.10,.34,dot(c_sky,vec3(.3,.59,.11)));}
vec3 way(vec4 from_,vec4 l_,float r0,float age){float px=from_.x,py=from_.y,pz=from_.z,a=from_.w,l0=l_.x,l1=l_.y,l2=l_.z,l3=l_.w;${WAY}
  return vec3(x,y,z);}
float land(vec2 p){if(sheet.w<.5)return -50.;vec2 q=clamp((p-sheet.xy)/sheet.z,vec2(0.),vec2(sheet.w-1.001));ivec2 i=ivec2(q);vec2 f=q-vec2(i);
  return mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,i+ivec2(1,0),0).r,f.x),mix(texelFetch(heights,i+ivec2(0,1),0).r,texelFetch(heights,i+ivec2(1,1),0).r,f.x),f.y);}
float delay(vec2 p){float r=max(1.,length(p)),lee=dot(p,wind_)/r;return max(0.,r-foot_)/(2.+(ahead_-2.)*(1.+lee)*.5);}
float drift(vec2 p){float r=max(1.,length(p)),lee=smoothstep(-.45,.75,dot(p,wind_)/r),much=.5+(lee-.5)*calm_;return mix(much,.75,1.-smoothstep(25.,55.,r))*(1.-smoothstep(130.,250.,r));}
`
// Before the pale sky, pale specks would be gone. So a third of them has the color of flowers, and a stream has one color.
const DUST = `vec3 dust(){float q=fract(luck.x*13.7);return q<.46?mix(c_flower,c_light,.12):q<.74?mix(c_sun,c_light,.4):mix(c_foam,c_light,.4);}
`
const SPECKS = HEAD + DUST + `
void main(){
  vec3 p=vec3(0.,-90.,0.);float a=0.,big=luck.y*luck.w,size=.034+.10*big*big,night=dark(),least=.75+1.1*big,k=more.w,wide=1.+1.8*night;vec3 tint=dust();
  vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vGlow=vec2(.25+.65*night,wide);
  if(k<.5){
    float age=gone_-more.y;
    if(age>0.&&gone_<${OVER}.){
      float flies=min(age,more.z),lies=max(0.,age-more.z);p=way(from,luck,more.x,flies);
      a=smoothstep(0.,.7,age)*(1.-smoothstep(${OVER - 22}.,${OVER}.,gone_))*(1.-smoothstep(30.,55.,lies));
      a*=.72+.28*sin(time*(1.3+2.*luck.z)+luck.x*40.);least*=mix(1.2,.8,step(.01,lies));
    }
  }else if(k<1.5){
    // What has come down near the visitor: always at the same places of the land, wherever he stands.
    vec2 box=vec2(46.);p.xz=eye.xz+mod(luck.xy*box-eye.xz+.5*box,box)-.5*box;float s=gone_-delay(p.xz);p.y=max(land(p.xz),0.)+.035;
    a=smoothstep(5.,16.,s)*(1.-smoothstep(52.,${OVER - 6}.,s))*step(luck.z,drift(p.xz)*1.1)*(1.-smoothstep(15.,23.,distance(p.xz,eye.xz)))*(.55+.45*sin(time*(1.1+luck.w)+luck.z*50.));size*=.8;
  }else if(k<2.5){
    // What flies by near him, for as long as the breath is here.
    vec2 box=vec2(38.);vec3 go=vec3(wind_.x,0.,wind_.y)*W*(.55+.4*luck.w);vec2 q=luck.xy*box+go.xz*gone_;p.xz=eye.xz+mod(q-eye.xz+.5*box,box)-.5*box;float s=gone_-delay(p.xz);
    p.y=max(max(land(p.xz),0.),eye.y-7.)+mod(luck.z*8.-.5*gone_*(.4+luck.w),8.)+.35*sin(time*1.1+luck.x*30.);
    a=smoothstep(0.,4.,s)*(1.-smoothstep(lasts_,lasts_+14.,s))*step(fract(luck.z*7.3+luck.x*3.1),drift(p.xz))*(1.-smoothstep(12.,19.,distance(p.xz,eye.xz)));
    a*=.85*smoothstep(1.5,4.5,distance(p,eye));vec3 d=normalize(go);y=normalize(cross(d,p-eye))*.8;x=d*2.4;size=.016+.022*luck.w;least=.8;wide=1.+.8*night;vGlow.y=wide;
  }else{
    // The light in a hole lies in it like a lid. It comes on when the breath gets there, and at night there is always a little of it.
    float s=gone_-more.y,on=smoothstep(0.,1.4,s)*(1.-smoothstep(lasts_-2.,lasts_+9.,s))*(1.+.10*sin(time*3.+luck.x*40.)),home=night*(.72+.10*sin(time*.7+luck.x*30.)),h=max(on,home);if(gone_>${OVER}.)h=home;
    p=from.xyz;size=more.x*2.;x=vec3(cos(from.w),0.,-sin(from.w));y=vec3(0.,1.,0.);a=min(1.,h);tint=mix(mix(c_sun,c_flower,.35),mix(c_foam,c_light,.4),.75*on)*(1.+.8*on);vGlow=vec2(.55+.3*night,2.6);
    vP=p+(x*corner.x+y*corner.y)*size*1.3;vAt=corner*2.6;vTint=vec4(tint,a);gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.);return;
  }
  float near_=length(p-eye),floor_=least*max(perPixel,.0015)*near_;a*=smoothstep(.4,1.4,near_)*mix(1.,.80,smoothstep(1.,6.,floor_/size));size=max(size,floor_);
  vP=p+(x*corner.x+y*corner.y)*size*wide;vAt=corner*wide;vTint=vec4(mix(tint,c_light,.35*night)*(1.+.7*night),a);
  gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.);
}`
// A line of the stream: the same way, seen over some seconds at once. corner.x goes across, and corner.y along it.
const STREAMS = HEAD + DUST + `
void main(){
  float age=gone_-more.y,over=2.6+3.6*luck.z,u=age-corner.y*over,a=0.;vec3 p=vec3(0.,-90.,0.);
  if(age>0.&&age<44.&&gone_<${OVER}.){
    float v=max(0.,u);p=way(from,luck,more.x,v);vec3 q=way(from,luck,more.x,v+.12),run=normalize(q-p+vec3(1e-5)),across_=normalize(cross(run,p-eye));float near_=length(p-eye);
    p+=across_*corner.x*max(.035+.05*luck.w,1.05*max(perPixel,.0013)*near_)*(1.-.7*abs(corner.y*2.-1.));
    a=step(0.,u+.02)*smoothstep(0.,1.4,v)*(1.-smoothstep(16.,38.,v))*(1.-smoothstep(${OVER - 40}.,${OVER - 10}.,gone_))*.86*smoothstep(5.,34.,near_);
  }
  float night=dark();vP=p;vAt=corner;vTint=vec4(mix(dust(),c_light,.30*night)*(1.+.2*night),a*(1.-.42*night));vGlow=vec2(.15+.7*night,1.);gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`
const SEEN = round => `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec2 vAt;in vec3 vP;flat in vec4 vTint;flat in vec2 vGlow;
void main(){
  float r=length(vAt),haze=airAmount(vP),a=vTint.a*${round ? '(vGlow.y<1.2?1.-smoothstep(.62,1.,r):r<1.?1.-smoothstep(.55,1.,r)*.72:.28*pow(max(0.,1.-(r-1.)/(vGlow.y-1.)),2.2))' : '(1.-smoothstep(.5,1.,abs(vAt.x)))'};
  if(a<.004)discard;vec3 c=air(vTint.rgb,vP)*a;outColor=vec4(c*(1.-.35*haze),a*(1.-vGlow.x));outShape=outHint=vec4(0.);
}`

// #region plume
// The breath in the picture of one stage. tend(t) is called for every picture, and does nearly nothing.
const uni = value => ({ value })
export class Plume {
  constructor(stage, breath, { seed = 1, height, level = 0 } = {}) {
    const { W, G, list, lines } = specks(breath, { seed, level }); Object.assign(this, { stage, breath, height, group: new T.Group(), list, W, G, todo: 0, seen: 0 }); const rng = random('near' + seed), luck = () => [rng(), rng(), rng(), rng()], still = n => Array.from({ length: n }, luck)
    this.U = { ...stage.U, W: uni(W), G: uni(G), gone_: uni(NEVER), heights: uni(null), sheet: uni(new T.Vector4()), wind_: uni(new T.Vector2(...breath.wind.to)), calm_: uni(Math.min(1, W / 3.6)), ahead_: uni(Math.max(2, W)), foot_: uni(45), lasts_: uni(breath.lasts) }
    const glow = mouths.map(m => [m.at[0], m.at[1] - level, m.at[2], m.turn, ...luck(), m.size, lateOf(m.t), 0, 3]), row = q => [...q.from, ...q.luck, q.r0, q.leaves, q.ends, 0]
    this.lights = glow.length; this.all = [...glow, ...list.map(row), ...still(MANY.fallen).map(l => [0, 0, 0, 0, ...l, 0, 0, 0, 1]), ...still(MANY.passing).map(l => [0, 0, 0, 0, ...l, 0, 0, 0, 2])]
    const made = (corners, index, rows, name) => { const g = new T.InstancedBufferGeometry(), b = new T.InstancedInterleavedBuffer(Float32Array.from(rows.flat()), 12, 1); g.setAttribute('corner', new T.BufferAttribute(Float32Array.from(corners), 2)); g.setIndex(index); ['from', 'luck', 'more'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(b, 4, 4 * i))); g.instanceCount = rows.length; const m = new T.Mesh(g, null); Object.assign(m, { frustumCulled: false, renderOrder: 7, name, onBeforeRender: stage.motes.onBeforeRender, onAfterRender: stage.motes.onAfterRender }); this.group.add(m); return m }
    const strip = [], order = []; for (let i = 0; i <= LONG; i++) { strip.push(-1, i / LONG, 1, i / LONG); if (i < LONG) { const a = 2 * i; order.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
    this.specks = made([-1, -1, 1, -1, 1, 1, -1, 1], [0, 1, 2, 0, 2, 3], this.all, 'specks'); this.lines = made(strip, order, lines.map(row), 'lines'); this.group.name = 'plume'; stage.scene.add(this.group)
  }
  // t: the time of the picture. night: is it dark enough for the lights in the holes?
  tend(t, night = false) {
    const { stage, U, breath } = this, gone = breath.out(t), on = gone < OVER, early = this.seen < 3; this.seen++; U.gone_.value = gone; this.settle(on ? this.list.length : this.todo + 24)
    this.group.visible = on || night || early; if (!this.group.visible) return          // in the first pictures it is there with nobody in it, so that the card has read the programs long before the breath
    this.lines.visible = on && gone < OVER - 10 || early; this.lines.geometry.instanceCount = on ? MANY.lines : 0; this.specks.geometry.instanceCount = on ? this.all.length : night ? this.lights : 0
    const land = stage.charted?.U; if (land) { U.heights.value = land.heights.value; U.sheet.value.copy(land.sheet.value) }
    if (this.from !== stage.bare || !this.specks.material) {          // the air of the place belongs to the program
      this.from = stage.bare; for (const [m, vertexShader, round] of [[this.specks, SPECKS, true], [this.lines, STREAMS, false]]) { m.material?.dispose?.(); m.material = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: U, vertexShader, fragmentShader: stage.rework(WORDS.SHARED + SEEN(round)), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }) }
    }
  }
  // Where the specks come down is worked out before the first breath, a few in every picture, and the rest at once if somebody cannot wait.
  settle(until) {
    const { list, W, G, height } = this, end = Math.min(list.length, until), row = this.specks.geometry.attributes.from.data; if (this.todo >= end) return
    for (let i = this.todo; i < end; i++) row.array[12 * (this.lights + i) + 10] = list[i].ends = landing(list[i], W, G, height); this.todo = end; row.needsUpdate = true
  }
  // How much there is to draw at this moment.
  get cost() { const { visible } = this.group, lines = visible && this.lines.visible; return { triangles: visible ? 2 * this.specks.geometry.instanceCount + (lines ? 2 * LONG * this.lines.geometry.instanceCount : 0) : 0, orders: +visible + lines } }
  dispose() { for (const m of this.group.children) { m.geometry.dispose(); m.material?.dispose?.() } this.group.removeFromParent() }
}
// #endregion
