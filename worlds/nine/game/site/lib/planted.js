// What has grown, on the card. thicket.js says which rows are drawn and in which form, and this file hands them to the card: the corners of every form once, and the rows of a picture whenever the eye has moved.
// A cast has corners of its own kind (cast.js), so it needs a program of its own that puts them in their place. What a pixel looks like is the same program as for all other surfaces.
import * as T from '../vendor/three.module.min.js'
import { Thicket, sidesOf, hazeAt, WIDE, ORDER } from './thicket.js'
import { FINE, SWAY, upTo } from './cast.js'
import { paints } from './pieces.js'
import { palettes, NAMES, color, shadowOf } from './palettes.js'
import { MARKS, onlyMarks, pruned, toneOf, darkerOf } from './press.js'
import { colored, quick, grainsOf, seenThrough } from './charted.js'
import { clamp } from './core.js'
import { LIVELY } from './alive.js'

const uni = value => ({ value })

// ---------------------------------------------------------------- programs

// #region place
// Where does a corner of a cast stand? A row says where the root is, how the thing is turned, and how large it is. fine is how many meters one pixel shows at a distance of one meter, and stand is where the visitor is.
// Every piece of the thing has a fineness of its own, e, because the crown of a tree is farther away than its foot: it grows, or shrinks until it is gone, around the middle line that belongs to its corners.
const BREEZE = 'uniform vec2 windLean;vec3 breeze(vec3 p){float t=time*1.1+p.x*.23+p.z*.19;return vec3(.62*sin(t)+.23*sin(2.3*t+p.y*.7),-.08*abs(sin(t)),.45*cos(t*.83)+.2*sin(1.9*t))*wind+vec3(windLean.x,-.25*length(windLean),windLean.y);}'          // the same as for all other surfaces (stage.js)
// haze: what stands behind much air has little contrast left, so it may be coarser than its distance asks for. The same formula stands in thicket.js, where the forms are chosen.
const PIECE = 'uniform float mist,wider;float haze(float d){float a=1.-exp(-mist*pow(max(0.,d-7.)*.026,1.5));return d*(1.+1.6*a*a*a);}float pieceSize(float e){return (wider>.5?min(exp2(cQ.w*6.),max(1.,e/cE.x)):1.)*(1.-smoothstep(.68,1.,e/cE.y));}'
const GROWN = `
in vec4 cP,cQ,cN,cA;in vec2 cE,cK;in vec4 gP,gQ,gR;
uniform float time,wind,fine,unlined,grown[7];uniform vec3 stand;
${BREEZE}
vec4 spin_;
vec3 turned(vec3 v){return v+2.*cross(spin_.xyz,cross(spin_.xyz,v)+spin_.w*v);}
${PIECE}
vec3 placed(){
  spin_=vec4(gQ.xyz,sqrt(max(0.,1.-dot(gQ.xyz,gQ.xyz))));
  float far=distance(stand.xz,gP.xz),g=pieceSize(max(gQ.w*cN.z,fine*haze(distance(stand,gP.xyz+turned(cQ.xyz)*gP.w))/gP.w));
  float s=1.-smoothstep(.74*gR.w,gR.w,far),v=grown[int(floor(gR.y/64.))];                       // small things rise out of the ground as one comes near
  if(v<1.)s*=smoothstep(0.,1.,(v-.55*min(far,70.)/70.)/.45);                                    // and a whole layer can be made to grow (the lens of the game view)
  vec3 p=gP.xyz+turned(cQ.xyz+(cP.xyz-cQ.xyz)*g)*gP.w*s;
  return p+breeze(p)*cP.w*${(SWAY * .1).toFixed(3)}*s;
}`
// Somebody lives on the grass. grown.grazed = { map, n, from: [x, z], side, round }: a square of the land as a picture with two numbers for each spot: at which second of their round those who eat there come by, and how much they take. What is as low as a bush is short from then on, and grows again
// in some minutes. It follows from the time, so nobody has to write it down again and again (herd.js works it out once).
const GRAZED = 'uniform highp sampler2D grazed_;uniform vec4 pasture_;uniform float ago_;float eaten(vec2 p,float kind){vec2 q=(p-pasture_.xy)*pasture_.z;if(kind<2.5||q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 0.;vec2 g=texture(grazed_,q).rg;float t=mod(time-ago_-g.r,pasture_.w);return g.g*smoothstep(0.,24.,t)*(1.-smoothstep(70.,450.,t));}'
const grownIn = grazed => grazed ? GROWN.replace('vec4 spin_;', () => GRAZED + '\nvec4 spin_;').replace('  vec3 p=gP.xyz+turned', () => '  s*=1.-eaten(gP.xz,floor(gR.y/64.));\n  vec3 p=gP.xyz+turned') : GROWN
// The same for a copy that stands in the graph like all others (part('bush').shape(cast(…))): its frame comes as three rows of a matrix. A cast has colors of its own, so the place of the first color is free for two
// other numbers: how large the cast is, and how fine it is at most.
const COPIED = `
in vec4 cP,cQ,cN,cA;in vec2 cE,cK;in vec4 iA,iB,iC,iRise,iData;in vec3 iTint;in vec2 iSway;
uniform float time,wind,fine;uniform vec3 focus,stand;
${BREEZE}
vec3 turned(vec3 v){vec3 x=vec3(iA.x,iB.x,iC.x),y=vec3(iA.y,iB.y,iC.y),z=vec3(iA.z,iB.z,iC.z);return normalize(x*v.x/dot(x,x)+y*v.y/dot(y,y)+z*v.z/dot(z,z));}
vec3 framed(vec3 v){vec4 q=vec4(v*iTint.x,1.);return vec3(dot(iA,q),dot(iB,q),dot(iC,q));}
${PIECE}
vec3 placed(){
  float g=pieceSize(max(iTint.y*cN.z,fine*haze(distance(stand,framed(cQ.xyz)))/(length(vec3(iA.y,iB.y,iC.y))*iTint.x)));
  vec3 p=framed(cQ.xyz+(cP.xyz-cQ.xyz)*g);p.y-=iRise.w*smoothstep(iRise.z*.80,iRise.z,distance(focus.xz,iRise.xy));
  return p+breeze(p)*(iSway.x+cP.w*${(SWAY * .1).toFixed(3)});
}`
// #endregion
// #region who
// Whoever reads one pixel of the hidden pictures back wants to know which plant is drawn there. So the number of its row, and of the thing on it, is written into this picture. Presses use the same number as luck,
// so it is multiplied with a large odd number, and only the last 23 bits are kept: neighbors in the list get numbers that lie far apart. The way back is another multiplication.
// A plant has up to 30 things. The place of a 31st says that the number is that of a thing in a block (blocks.js).
const MIX = 5184445, BITS = 8388608, BACK = (() => { let v = 1n; for (let k = 0; k < 5; k++) v = v * (2n - BigInt(MIX) * v) & BigInt(BITS - 1); return Number(v < 0n ? v + BigInt(BITS) : v) })()
export const rowOf = number => { const k = number * BITS; if (!(k > 0) || k !== Math.floor(k)) return null; const n = Number(BigInt(k) * BigInt(BACK) & BigInt(BITS - 1)); return n % 32 ? { row: n >> 5, thing: n % 32 - 1 } : null }
// The same on the card. Rows from THRONGS on belong to those who are neither plants nor things in a block: the members of a throng (throng.js), 8,192 for each.
export const THRONGS = 131072, NUMBERED = `
float numbered(uint row,uint thing){return float((row*32u+thing+1u)*${MIX}u&${BITS - 1}u)/${BITS}.;}`
// #endregion
// #region dressed
// Its colors stand in a small picture with one line for each look, and three points in it for each region: the light color and how much it glows, the dark one and how fine its marks are, the one at its far end and which marks it has.
const DRESSED = copied => `${LIVELY}
uniform highp sampler2D looks;out vec3 vP,vN,vTint,vShade,vTip,vLocal;out vec2 vRaw,vPace;flat out vec4 vData,vWho;
void main(){
  vec3 p=placed();float size=${copied ? 'length(vec3(iA.y,iB.y,iC.y))*iTint.x' : 'gP.w'},block=${copied ? 'step(iData.x,-.5)' : '0.'},region=${copied ? 'mix(iTint.z,floor(cK.x/4096.),block)' : 'mod(gR.y,64.)'},tone=${copied ? '0.' : 'gR.z'},who=${copied ? 'mix(iData.x*977.,0.,block)' : 'gR.x'},look_=mix(cK.x,mod(cK.x,4096.),block);
  vec2 e=cN.xy;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);vN=turned(normalize(n));
  ivec2 at=ivec2(3*int(region+.5),int(look_+.5));vec4 a=texelFetch(looks,at,0),b=texelFetch(looks,at+ivec2(1,0),0),c=texelFetch(looks,at+ivec2(2,0),0);
  vTint=mix(a.rgb,tone>0.?c.rgb:b.rgb,abs(tone)*.22);vShade=b.rgb;vTip=mix(c.rgb,b.rgb,max(-tone,0.)*.18);          // no two plants of a kind are quite the same
  vLocal=cP.xyz*size;vRaw=cA.xy;vPace=cA.zw/size;
  vWho=vec4(${copied ? `block>.5?.05+.9*float(((uint(-iData.x-1.+cK.y+.5)*32u+31u)*${MIX}u)&8388607u)/8388608.:iData.x+.0003*mod(cK.y,97.)` : `.05+.9*float(((uint(who)*32u+1u+uint(mod(cK.y,30.)))*${MIX}u)&8388607u)/8388608.`},region,${copied ? 'iA.w,iC.w' : 'gP.x,gP.z'});vData=vec4(.05+.9*fract(who*.6180340+cK.y*.3271),b.a,a.a>=1.?lively(a.a,${copied ? 'mix(vec3(iA.w,iB.w,iC.w),p,block)' : 'gP.xyz'},p,cA.x,fract(who*.6180340),stand):a.a,c.a);
${copied ? '' : `  if(unlined>0.){float wide_=gP.w/max(1e-6,fine*distance(stand,gP.xyz));if(wide_<unlined*(.55+.9*fract(who*.7548777)))vWho.x=.021;}          // too small for a line of its own: it takes the number of the land
`}  vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
// #endregion
const DEPTH = 'precision highp float;out vec4 o;void main(){o=vec4(1.);}'

// The program for the pixels is the one of all surfaces, with three changes: who is drawn there is a number of its own, colors of the marks come from the region of the thing, and without torn sheets nothing has to be left out,
// so the card can skip whatever is hidden before it works out its color.
export function dressed(text, { regions = false, whole = false, marks = null } = {}) {
  let t = text.replace('flat in vec4 vData;', 'flat in vec4 vData,vWho;').replace('order>0.?order:vData.x', 'order>0.?order:vWho.x')
  if (whole) t = t.replace(/ *if\(abs\(mirror-1\.\)[^\n]*discard;[^\n]*\n/, '').replace(/ *if\(look!=6\.(?:&&look<18\.5)?&&vRaw\.y>5\.\)\{[\s\S]*?\n  \}\n/, '')
  t = quick(marks ? onlyMarks(t, marks) : t)          // marks: the numbers of those that occur
  if (regions) t = colored(t, { first: 'region_=vWho.y;' })
  return pruned(t)
}

// ---------------------------------------------------------------- colors

// #region looks
// The picture with the colors of all looks, for every region of a place. It is written again when a palette has changed, or when there are more looks than before.
export class Looks {
  constructor() { this.high = 0; this.key = null; this.map = uni(null); this.colors = uni(null) }
  // list: one palette for each region
  write(list, key = list) {
    const regions = Math.max(1, list.length); if (this.key === key && this.many === paints.length && this.regions === regions) return
    if (paints.length > this.high || regions !== this.regions) { this.map.value?.dispose(); this.high = Math.max(64, 1 << Math.ceil(Math.log2(paints.length + 8))); this.map.value = picture(3 * regions, this.high); this.colors.value?.dispose(); this.colors.value = picture(NAMES.length, regions); this.regions = regions; this.key = null }
    const from = this.key === key ? this.many : 0, A = this.map.value.image.data, B = this.colors.value.image.data, wide = 3 * regions
    list.forEach((palette, r) => {
      for (let k = from; k < paints.length; k++) {
        const p = paints[k], tint = p.tint ?? 'stone', own = color(tint, palette), dark = p.shade !== undefined ? color(p.shade, palette) : shadowOf(tint, palette), tip = color(p.fade ?? tint, palette), o = 4 * (k * wide + 3 * r), dim = p.dim ?? 0
        for (let c = 0; c < 3; c++) { A[o + c] = own[c] + (dark[c] - own[c]) * dim; A[o + 4 + c] = dark[c]; A[o + 8 + c] = tip[c] + (dark[c] - tip[c]) * dim }
        A[o + 3] = p.glow ?? 0; A[o + 7] = p.grain ?? 1; A[o + 11] = lookOf(p)
      }
      NAMES.forEach((n, i) => { const c = color(n, palette), o = 4 * (r * NAMES.length + i); B[o] = c[0]; B[o + 1] = c[1]; B[o + 2] = c[2]; B[o + 3] = 1 })
    })
    this.map.value.needsUpdate = this.colors.value.needsUpdate = true; this.key = key; this.many = paints.length
  }
  dispose() { this.map.value?.dispose(); this.colors.value?.dispose(); this.key = null; this.high = 0 }
}
// #endregion
const picture = (w, h) => { const t = new T.DataTexture(new Float32Array(4 * w * h), w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; return t }
// Marks, tone, how dark it is printed and how worn it is, in one number, as in stage.js.
export const lookOf = p => MARKS[p.marks ?? 'plain'] + 32 * toneOf(p.tone) + 512 * darkerOf(p.darker ?? 0) + .499 * clamp(p.wear ?? .5)

// ---------------------------------------------------------------- surfaces

// The corners of one form, ready for the card. All orders that draw this form share them.
const surfaces = new WeakMap()
export function cornersFor(form) {
  let s = surfaces.get(form); if (s) return s
  const add = (array, size, norm) => new T.BufferAttribute(array, size, norm), half = (array, size) => Object.assign(add(array, size), { isFloat16BufferAttribute: true })          // half numbers. The class of three.js for them would keep a copy of the list
  surfaces.set(form, s = { cP: add(form.place, 4, true), cQ: add(form.middle, 4, true), cN: add(form.normal, 4, true), cA: half(form.marks, 4), cE: half(form.when, 2), cK: add(form.who, 2, false), index: new T.BufferAttribute(form.index, 1) })
  return s
}
const PARTS = [['gP', 0], ['gQ', 4], ['gR', 8]]

// #region lenses
// Another look at the same things, for whoever wants to see how it works. Instead of its own colors, everything gets one that says which of its forms is drawn (0: the best one), in which cell it lies, to which layer it belongs, or to which region.
const LENSES = { forms: 'ramp(told_.x)', layers: 'some(told_.y)', cells: 'some(floor(57.*hash(floor(vWho.zw/told_.z)+told_.y)))', regions: 'some(vWho.y+3.)' }
// #endregion

// The programs of a floor, as pairs of texts for corners and faces, before anything has grown there: plants and casts (foresee.js).
export const grownTexts = (bare, marks, grazed = true) => [[grownIn(grazed) + DRESSED(false), dressed(bare, { regions: true, whole: true, marks })], [COPIED + DRESSED(true), dressed(bare, { regions: true, marks })]]
// #region planted
// Everything that has grown in the place of one stage.
export class Planted {
  constructor(stage, grown, how) {
    this.stage = stage; this.grown = grown; this.thicket = new Thicket(grown, how); this.groups = { eye: new T.Group(), mirror: new T.Group() }; this.sun = new T.Scene(); this.lamp = new T.Scene(); for (const g of [...Object.values(this.groups), this.sun, this.lamp]) { g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false } this.groups.mirror.visible = false
    this.last = {}; this.thicket.calm = stage.constructor.calm; this.thicket.news = () => { this.touch(); stage.dirtyShadow = true; stage.dark?.gleam.news(); stage.news?.() }; const { from } = stage.settings; this.thicket.foresee([from[0], from[2]])
    this.U = { ...stage.U, looks: stage.looks.map, colorsOf: stage.looks.colors, grains: uni(grainsOf()), fine: uni(FINE), grown: uni(new Float32Array(7).fill(1)), stand: uni(new T.Vector3()), told_: uni(new T.Vector3()) }
    const common = { glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.U }; this.common = common; this.program = grownIn(grown.grazed)
    if (grown.grazed) { const { map, n, from, side, round } = grown.grazed, t = new T.DataTexture(map, n, n, T.RGFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; this.U.grazed_ = uni(t); this.U.pasture_ = uni(new T.Vector4(from[0], from[1], 1 / side, round)); this.U.ago_ = grown.grazed.ago ?? uni(0) }
    this.shade = new T.ShaderMaterial({ ...common, vertexShader: `${this.program}\nvoid main(){gl_Position=projectionMatrix*viewMatrix*vec4(placed(),1.);}`, fragmentShader: DEPTH, colorWrite: false })
    stage.scene.add(this.groups.eye, this.groups.mirror)
  }
  // The same place with other plants. The programs, the forms and the orders stay.
  renew(grown) { this.grown = grown; this.thicket = this.thicket.renewed(grown); const { from } = this.stage.settings; this.thicket.foresee([from[0], from[2]]); this.touch() }
  // The programs follow those of the stage: a place may have light and air of its own.
  materials() {
    const { bare, lens, settings } = this.stage, regions = !!settings.regions; if (this.from === bare && this.lens === lens && this.regions === regions) return; this.from = bare; this.lens = lens; this.regions = regions; this.surface?.dispose(); this.glassy?.dispose()
    const make = whole => new T.ShaderMaterial({ ...this.common, vertexShader: this.program + DRESSED(false), fragmentShader: seenThrough(dressed(bare, { regions, whole, marks: this.stage.dark?.worn.casts }), lens, LENSES[lens]) })
    this.surface = make(true); this.glassy = this.stage.dark ? this.surface : make(false);          // in the dark look, the mirror cuts off what lies below the water by itself (stage.js, cutBelow)
    for (const pass of ['eye', 'mirror']) for (const m of this.groups[pass].children) m.material = pass === 'eye' ? this.surface : this.glassy
  }
  // Which of the rows does this camera see? They are chosen again when it has moved half a meter or turned a little. Until then the last choice is good, because it holds a little more than was seen.
  // pass: 'eye', 'sun', 'lamp' or 'mirror'. h: how many pixels the picture is high.
  choose(camera, pass, h) {
    const { stage, thicket, last } = this, { position: eye } = stage.stand, was = last[pass], e = camera.matrixWorld.elements, p = camera.projectionMatrix.elements, sun = pass === 'sun' || pass === 'lamp', fine_ = stage.constructor.fine, perPixel = stage.pixelAt(h), ratio = perPixel / FINE / fine_
    this.U.stand.value.copy(eye); this.U.fine.value = perPixel / fine_ * (sun || pass === 'mirror' ? 2 : 1); ORDER.forEach((n, k) => { this.U.grown.value[k] = stage.grown[n] ?? 1 })
    const same = was && was.version === this.version && !(thicket.growing && (thicket.renews || pass === 'eye')) && Math.abs(ratio / was.ratio - 1) < .02 && Math.hypot(eye.x - was.eye[0], eye.y - was.eye[1], eye.z - was.eye[2]) < .5 && Math.hypot(e[12] - was.at[0], e[13] - was.at[1], e[14] - was.at[2]) < .6 && e[8] * was.back[0] + e[9] * was.back[1] + e[10] * was.back[2] > .9996 && Math.abs(p[0] - was.p[0]) + Math.abs(p[5] - was.p[1]) < 1e-3
    if (same) return thicket.sent[pass]
    last[pass] = { version: this.version, ratio, eye: [eye.x, eye.y, eye.z], at: [e[12], e[13], e[14]], back: [e[8], e[9], e[10]], p: [p[0], p[5]] }
    const list = thicket.choose({ planes: sidesOf(VIEW.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements), eye: [eye.x, eye.y, eye.z], ratio, pass, coarse: sun || pass === 'mirror' ? 2 : 1, reach: Math.min(1, .5 + .5 * fine_), mist: sun ? 0 : stage.U.mist.value, apart: !!stage.lens })
    this.materials(); const home = sun ? this[pass] : this.groups[pass]; for (const m of home.children) m.visible = false
    list.forEach((o, k) => { const m = o.mesh ??= this.meshFor(o, home, pass); this.send(o, m); m.visible = true; m.renderOrder = -5 + k * 1e-3 })          // the nearest first: what they hide does not have to be drawn
    stage.looks.write(stage.palettes, stage.shown)          // a form that is new may have brought new looks
    return thicket.sent[pass]
  }
  meshFor(order, home, pass) {
    const s = cornersFor(order.made.form), g = new T.InstancedBufferGeometry(); for (const k of ['cP', 'cQ', 'cN', 'cA', 'cE', 'cK']) g.setAttribute(k, s[k]); g.setIndex(s.index)
    const dim = pass === 'sun' || pass === 'lamp', m = new T.Mesh(g, dim ? this.shade : pass === 'eye' ? this.surface : this.glassy); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.order = order; if (!dim) m.onBeforeRender = (r, sc, c, g, material) => { if (!this.stage.lens) return; this.U.told_.value.set(order.shown ?? order.level, order.bed.number, order.bed.side); material.uniformsNeedUpdate = true }
    home.add(m); return m
  }
  // The rows of an order go to the card.
  send(order, mesh) {
    const g = mesh.geometry; if (mesh.rows !== order.rows) { delete g._maxInstanceCount;          // three.js remembers how many rows the first buffer had
      const b = mesh.buffer = new T.InstancedInterleavedBuffer(order.rows, WIDE, 1); b.setUsage(T.DynamicDrawUsage); for (const [name, at] of PARTS) g.setAttribute(name, new T.InterleavedBufferAttribute(b, 4, at)); mesh.rows = order.rows }
    if (mesh.news !== order.news) { mesh.buffer.clearUpdateRanges(); mesh.buffer.addUpdateRange(0, order.n * WIDE); mesh.buffer.needsUpdate = true; mesh.news = order.news }
    g.instanceCount = order.n; g.setDrawRange(0, order.length)
  }
  // Something else has changed: a layer was switched off, or a quality was chosen.
  touch() { this.version = (this.version ?? 0) + 1 }
  layer(name, on) { for (const b of this.thicket.beds) if (b.name === name) b.on = on; this.touch() }
  // Who is drawn at a pixel whose hidden number is this one?
  whose(number) { const q = rowOf(number); return q && this.thicket.whose(q.row) }
  get meshes() { return [...this.groups.eye.children, ...this.groups.mirror.children, ...this.sun.children, ...this.lamp.children] }
  rest() { for (const m of this.meshes) m.geometry.dispose() }
  dispose() { this.thicket.gone = true; this.rest(); for (const m of [this.surface, this.glassy, this.shade, this.U.grazed_?.value]) m?.dispose(); this.stage.scene.remove(this.groups.eye, this.groups.mirror) }
}
// #endregion

// #region copied
// Casts that stand in the graph, like any other shape. The stage keeps a row of numbers for every copy (ROWS). For each camera we sort the copies by the form that they need, and draw each of these lists with one order.
export class Copied {
  constructor(stage, rows) {
    this.stage = stage; this.rows = rows; this.groups = { eye: new T.Group(), mirror: new T.Group() }; this.sun = new T.Scene(); this.lamp = new T.Scene(); for (const g of [...Object.values(this.groups), this.sun, this.lamp]) g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; this.groups.mirror.visible = false
    this.U = { ...stage.U, looks: stage.looks.map, colorsOf: stage.looks.colors, grains: uni(grainsOf()), fine: uni(FINE), stand: uni(new T.Vector3()), told_: uni(new T.Vector3()) }; this.common = { glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.U }
    this.shade = new T.ShaderMaterial({ ...this.common, vertexShader: `${COPIED}\nvoid main(){gl_Position=projectionMatrix*viewMatrix*vec4(placed(),1.);}`, fragmentShader: DEPTH, colorWrite: false }); stage.scene.add(this.groups.eye, this.groups.mirror)
  }
  materials() {
    const { bare, lens, settings } = this.stage, regions = !!settings.regions; if (this.from === bare && this.lens === lens && this.regions === regions) return; this.from = bare; this.lens = lens; this.regions = regions; this.surface?.dispose()
    this.surface = new T.ShaderMaterial({ ...this.common, vertexShader: COPIED + DRESSED(true), fragmentShader: seenThrough(dressed(bare, { regions, marks: this.stage.dark?.worn.casts }), lens, { ...LENSES, layers: undefined }[lens]) }); for (const g of Object.values(this.groups)) for (const m of g.children) m.material = this.surface
  }
  // What the stage writes in place of a color.
  static dress(shape, region = 0) { return [shape.size, FINE * shape.levels.near / shape.size, region] }
  // seen: does the camera see copy number i? Gives how many triangles and orders it takes.
  // A block is as near as the nearest thing in it. It has one copy, so whatever is gone at its distance stands at the end of its list, and can be left out.
  sift(shape, mesh, name, look, seen, h) {
    const { levels, size } = shape, { block } = mesh.nodes[0], beside = block ? shape.wide : 0, { position: e } = this.stage.stand, sets = (mesh.forms ??= {})[name] ??= [], n = mesh.nodes.length, coarse = name === 'eye' ? 1 : 2, perPixel = this.stage.pixelAt(h)
    this.U.stand.value.copy(e); this.U.fine.value = perPixel * coarse; const key = `${look} ${mesh.news} ${n} ${e.x} ${e.y} ${e.z} ${perPixel}`
    if (sets.key !== key) {
      sets.key = key; const a = mesh.geometry.attributes, A = a.iA.array, B = a.iB.array, C = a.iC.array; for (const s of sets) if (s) s.n = 0
      for (let i = 0; i < n; i++) {
        if (!seen(i)) continue; const scale = Math.hypot(A[4 * i + 1], B[4 * i + 1], C[4 * i + 1]) || 1e-6, far = perPixel / FINE * coarse * hazeAt(Math.max(0, Math.hypot(A[4 * i + 3] - e.x, C[4 * i + 3] - e.z) - beside), name === 'sun' || name === 'lamp' ? 0 : this.stage.U.mist.value) / scale; let l = levels.length - 1; while (l > 0 && levels[l].far > far) l--
        const s = sets[l] ??= this.meshFor(levels[l].form, name, l, block); if (s.room < n) this.roomFor(s, mesh.room); s.long = block ? upTo(levels[l].form, far) : s.geometry.index.count; if (block) s.geometry.setDrawRange(0, s.long)
        for (const [row, wide] of this.rows) { const from = a[row].array, to = s.geometry.attributes[row].array; for (let c = 0; c < wide; c++) to[s.n * wide + c] = from[i * wide + c] } s.n++
      }
      for (const s of sets) if (s) { s.geometry.instanceCount = s.n; if (s.n) for (const [row, wide] of this.rows) { const q = s.geometry.attributes[row]; q.clearUpdateRanges(); q.addUpdateRange(0, s.n * wide); q.needsUpdate = true } }
    }
    let triangles = 0, orders = 0; for (const s of sets) if (s) { s.visible = s.n > 0 && s.long > 0; if (s.visible) { orders++; triangles += s.n * s.long / 3 } } return [triangles, orders]
  }
  meshFor(form, name, level, block) {
    const s = cornersFor(form), g = new T.InstancedBufferGeometry(); for (const k of ['cP', 'cQ', 'cN', 'cA', 'cE', 'cK']) g.setAttribute(k, s[k]); g.setIndex(s.index)
    this.materials(); const sun = name === 'sun' || name === 'lamp', m = new T.Mesh(g, sun ? this.shade : this.surface); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.room = m.n = 0; if (!sun) m.onBeforeRender = (r, sc, c, g, material) => { if (!this.stage.lens) return; this.U.told_.value.set(level, block?.first ?? 0, 1e6); material.uniformsNeedUpdate = true }; (sun ? this[name] : this.groups[name]).add(m); return m
  }
  roomFor(m, room) { m.room = room; m.geometry.dispose(); delete m.geometry._maxInstanceCount; for (const [row, wide] of this.rows) m.geometry.setAttribute(row, new T.InstancedBufferAttribute(new Float32Array(room * wide), wide).setUsage(T.DynamicDrawUsage)) }
  leave(mesh, name) { for (const m of mesh.forms[name] ?? []) if (m) m.visible = false; if (mesh.forms[name]) mesh.forms[name].key = null }          // nothing of it in this picture
  discard(mesh) { for (const k in mesh.forms) for (const m of mesh.forms[k]) if (m) { m.geometry.dispose(); m.removeFromParent() } mesh.forms = {} }
  dispose() { for (const m of [this.surface, this.shade]) m?.dispose() }
}
// #endregion
const VIEW = new T.Matrix4()
