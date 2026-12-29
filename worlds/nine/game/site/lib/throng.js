// Throngs: crowds of small animals, hundreds or thousands of them, that belong to the picture and not to the parts. The card works out where each of them is, from the time and a few numbers of its own,
// so they cost the processor nothing. They are drawn with the same ink, the same light and the same colors as everything else (stage.js), and they throw shadows.
// A throng has a body, made of a few shapes, and a motion, a piece of program for the card. Where somebody is follows from the time alone, so two visitors see the same, and nobody has to remember anything.
import * as T from '../vendor/three.module.min.js'
import { compose, fail, kindOf } from './core.js'
import { paces, Stage } from './stage.js'
import { NUMBERED, THRONGS } from './planted.js'
import { color, shadowOf } from './palettes.js'
import { MARKS, onlyMarks, pruned, toneOf, darkerOf, FIGURE } from './press.js'

const uni = value => ({ value })

// ---------------------------------------------------------------- a body

// #region bodyOf
// One body out of pieces: [{ shape, at, turn, tilt, roll, size, tint, shade, fade, marks, tone, grain, glow, lit, limb, hip, dye }]. limb: a number for whatever moves by itself, such as a leg or a wing, 0 for the rest, and hip: the point where it turns. glow: a number, or [always, times what the motion says], and lit: whoever glows takes the color of light. dye: the number of the paint it wears, if it is not its own.
// Pieces with the same paint share it. own: the paints as a list, if somebody wants to count them himself. The answer has one row for every corner, and the paints.
export function bodyOf(pieces, own = null) {
  const P = [], N = [], raw = [], pace = [], limb = [], dye = [], index = [], paints = [], known = new Map(), paintOf = ({ tint = 'stone', shade, fade, marks = 'plain', tone, grain = 1, glow = 0, lit = false, darker = 0 }) => { const paint = { tint, shade, fade, marks, tone, grain, glow, lit, ...darker && { darker } }, key = JSON.stringify(paint); if (own || !known.has(key)) known.set(key, paints.push(paint) - 1); return known.get(key) }
  own?.forEach(paintOf); const worn = pieces.map((p, k) => p.dye ?? (own ? k : paintOf(p))); if (paints.length > 8) fail('E611', `this body has ${paints.length} paints, and there is room for 8`, 'Let some of its pieces wear the same.')
  pieces.forEach(({ shape, at = [0, 0, 0], turn = 0, tilt = 0, roll = 0, size = 1, limb: moves = 0, hip = [0, 0, 0] }, k) => {
    const m = compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], turn, tilt, roll, 0, 0, size), mesh = kindOf(shape) === 'shape' ? shape.mesh() : shape.position ? shape : Array.isArray(shape) ? flat(shape) : flat(shape.triangles, shape.along), { position: p, normal: n, along, across, index: I } = mesh, first = P.length / 3, fast = paces(mesh), sq = [0, 1, 2].map(c => m[4 * c] ** 2 + m[4 * c + 1] ** 2 + m[4 * c + 2] ** 2)
    for (let i = 0; i < along.length; i++) {
      const [x, y, z] = [p[3 * i], p[3 * i + 1], p[3 * i + 2]], u = [n[3 * i] / sq[0], n[3 * i + 1] / sq[1], n[3 * i + 2] / sq[2]], w = [0, 1, 2].map(r => m[r] * u[0] + m[4 + r] * u[1] + m[8 + r] * u[2]), l = Math.hypot(...w) || 1, scale = Math.sqrt((sq[0] + sq[1] + sq[2]) / 3)
      for (let r = 0; r < 3; r++) { P.push(m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); N.push(w[r] / l) } raw.push(along[i], across[i]); pace.push(fast[2 * i] / scale, fast[2 * i + 1] / scale); limb.push(...hip, typeof moves === 'function' ? moves(x, y, z, i) : moves); dye.push(worn[k])
    }
    for (const i of I) index.push(first + i)
  })
  return { position: Float32Array.from(P), normal: Float32Array.from(N), raw: Float32Array.from(raw), pace: Float32Array.from(pace), limb: Float32Array.from(limb), dye: Float32Array.from(dye), index, paints, triangles: index.length / 3 }
}
// A shape may also be a list of triangles that somebody has written down, [[a, b, c], …], each corner a point, or { triangles, along }: along(corner) says how far along the piece it lies, from 0 to 1.
const flat = (list, far = p => Math.min(1, Math.abs(p[0]) * 1.6)) => { const position = [], normal = [], along = [], across = [], index = []; for (const [a, b, c] of list) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { index.push(position.length / 3); position.push(...p); normal.push(...n.map(v => v / l)); along.push(far(p)); across.push(.5) } } return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) } }
// #endregion

// ---------------------------------------------------------------- the program

// #region program
// A motion is a text that defines two functions. Body live() says where this one is: at, three axes, its size, how strongly it glows, whether it is there at all, and fresh, how much its tint goes over to the color of its tips. It may read luck (four numbers of its own), rowA to rowD (what the processor has written for it), and all uniforms of the throng. If it defines WORN(d), it can choose another paint for a piece that wears number d.
// void bend(inout vec3 p, inout vec3 n, vec3 hip, float limb, Body b) moves a limb.
const HEAD = `in vec3 position_,normal_;in vec2 raw_,pace_;in vec4 limb_;in float dye_;LUCK
uniform float time,perPixel,region_of,many_,fine_,gone_,hour_,first_,skip_;uniform vec3 eye,guest_,lit_;uniform vec3 dyes[24];uniform vec4 hows[8];uniform highp sampler2D heights;uniform vec4 sheet;uniform highp sampler2D ways_;
struct Body{vec3 at,x,y,z;float size,glow,show,beat,pose,fresh;};
float land(vec2 p){if(sheet.w<.5)return 0.;vec2 q=clamp((p-sheet.xy)/sheet.z,vec2(0.),vec2(sheet.w-1.001));ivec2 i=ivec2(q);vec2 f=q-vec2(i);
  return mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,i+ivec2(1,0),0).r,f.x),mix(texelFetch(heights,i+ivec2(0,1),0).r,texelFetch(heights,i+ivec2(1,1),0).r,f.x),f.y);}
// A way that was worked out before: row number k of the table, u from 0 to 1 along it.
vec4 way(float k,float u){float n=float(textureSize(ways_,0).x)-1.,q=clamp(u,0.,1.)*n,i=min(floor(q),n-1.);return mix(texelFetch(ways_,ivec2(int(i),int(k)),0),texelFetch(ways_,ivec2(int(i)+1,int(k)),0),q-i);}
// Three axes for a body that looks along f, with its back towards u.
void face(inout Body b,vec3 f,vec3 u){b.z=normalize(f);b.x=normalize(cross(u,b.z));b.y=cross(b.z,b.x);}
// A tube along a bow from a through c to d. The corner says how far along it lies, and to which side.
void along_(inout vec3 p,inout vec3 n,vec3 a,vec3 c,vec3 d,float thick){float u=p.y,v=1.-u;vec3 q=2.*c-.5*(a+d),m=v*v*a+2.*v*u*q+u*u*d,t=normalize(2.*v*(q-a)+2.*u*(d-q)+vec3(1e-5)),s=normalize(cross(t,vec3(.02,.03,1.))),r=cross(s,t);n=normalize(s*n.x+r*n.z+t*n.y*.06);p=m+(s*p.x+r*p.z)*thick;}
void turned(inout vec3 p,inout vec3 n,vec3 hip,vec3 axis,float a){float c=cos(a),s=sin(a);p-=hip;p=p*c+cross(axis,p)*s+axis*dot(axis,p)*(1.-c)+hip;n=n*c+cross(axis,n)*s+axis*dot(axis,n)*(1.-c);}
`
// In a lane, everybody walks behind somebody else, and the numbers go along it. So whoever is near the visitor has numbers in a row, and gets the fine body, and all others the simple one. Their luck follows from their number.
const LUCKY = `vec4 luck;const vec4 rowA=vec4(0.),rowB=vec4(0.),rowC=vec4(0.),rowD=vec4(0.);vec4 lucky(float i){vec4 q=fract(vec4(i)*vec4(.1031,.1030,.0973,.1099)+.31);q+=dot(q,q.wzxy+33.33);q=fract((q.xxyz+q.yzzw)*q.zywx);return vec4(q.xyz,(i+q.w)/many_);}`
const PLACED = `MEMBER
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b=live();if(b.show<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 p=position_,n=normal_;if(limb_.w>.5)bend(p,n,limb_.xyz,limb_.w,b);vec3 w=b.at+b.size*(b.x*p.x+b.y*p.y+b.z*p.z);float pen_=0.;
  PENNED`
// #region pen
// Whoever draws a face has one pen, and it does not get finer when the face is far away. So the strokes in a face are never thinner than the pen, and when there is no room left for one of them, he leaves it out: first the wrinkles, then the lower lids, the nostrils and the brows. What stays longest is a line and a dot for each eye, and the mouth.
// pen_: how wide the pen is there, in meters of the body. limb_.w: 2 and a stroke that lies on the skin, 3 and one that stays behind the lids, 4 the white of a face, which stays blank as soon as the pen is too wide for its folds, 5 the same for a neck. Behind the point stands ten times the width at which the stroke is left out, and n says which way its edge moves (slide.js, headed).
const PENNED = `
#ifdef PENS
  {vec3 to_=eye-w;float d_=max(length(to_),.01);to_/=d_;pen_=d_/b.size*max(1.2*perPixel,.0010);
  if(limb_.w>1.5&&limb_.w<3.5){float kind_=floor(limb_.w),reach_=.1*(limb_.w-kind_);vec3 g_=b.x*n.x+b.y*n.y+b.z*n.z;w+=b.size*(pen_<reach_?normalize(g_+vec3(0.,1e-6,0.))*.45*pen_+to_*(kind_<2.5?.0012+.6*pen_:.00035):-.03*to_);n=vec3(dot(b.x,to_),dot(b.y,to_),dot(b.z,to_));}
  if(limb_.w<1.5)pen_=-pen_;}
#endif
`
// The folds of a hand are drawn as long as the pen fits between two fingers. Those of a face are never drawn, unless one is so close that one could kiss it: whoever draws every fold around an eye draws somebody who is ill.
const BLANK = 'mix((viewMatrix*vec4(n,0.)).xyz,vec3(0.,0.,1.),smoothstep(.0004,.0006,vFine_>0.?vFine_:look==4.?-.14*vFine_:0.))'
// #endregion
const DRAWN = (motion, lane) => member(`out vec3 vP,vN,vTint,vShade,vTip,vLocal;out vec2 vRaw,vPace;flat out vec4 vData;flat out float vWho_;out float vFine_;uniform int who_;${NUMBERED}
${HEAD}${motion}
#ifndef WORN
#define WORN(d) d
#endif
void main(){${PLACED}vFine_=pen_;vWho_=numbered(uint(who_+gl_InstanceID),30u)+(limb_.w>1.5&&limb_.w<4.5&&pen_>0.?1./16777216.:0.);          // a head has a number of its own, half a step farther than that of its body. So there is a line between a jaw and a neck, white before white
  int k=int(WORN(dye_)+.5);vP=w;vN=normalize(b.x*n.x+b.y*n.y+b.z*n.z+vec3(0.,1e-6,0.));vLocal=p*b.size;vRaw=raw_;vPace=pace_/b.size;float on=hows[k].z<0.?b.glow:0.;vTint=mix(dyes[3*k],lit_,on);vShade=mix(dyes[3*k+1],lit_,on*.8);vTip=mix(dyes[3*k+2],lit_,on);if(b.fresh>0.)vTint=mix(vTint,dyes[3*k+2],b.fresh);vData=vec4(region_of+.05+.9*luck.x,hows[k].x,hows[k].y+abs(hows[k].z)*b.glow,hows[k].w);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`, lane)
export const programOf = DRAWN          // for whoever wants to test a motion without a picture
const DEEP = (motion, lane) => member(`${HEAD}${motion}
void main(){${PLACED}gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, lane)
// #region written
// Where is everybody at this moment, and how does he hold his legs? Only the card knows. So it can write its answer down: the program that draws a throng puts every corner into one point of a table, and not into the picture, and the table is read back.
// what_: 0 the corner and its paint, 1 which way it faces and the size of the body, 2 how fresh and how bright, 3 for whoever wants to know no more than where they are.
const WRITES = (motion, lane) => member(`flat out vec4 vOut;uniform int what_,corners_;uniform ivec2 table_;
${HEAD}${motion}
#ifndef WORN
#define WORN(d) d
#endif
void main(){${PLACED}
  int cell=gl_InstanceID*corners_+gl_VertexID;gl_PointSize=1.;gl_Position=vec4((vec2(cell%table_.x,cell/table_.x)+.5)/vec2(table_)*2.-1.,0.,1.);
  vOut=what_==0?vec4(w,1.+WORN(dye_)):what_==1?vec4(normalize(b.x*n.x+b.y*n.y+b.z*n.z+vec3(0.,1e-6,0.)),b.size):what_==2?vec4(b.fresh,b.glow,luck.x,b.show):vec4(b.at,b.size);
}`, lane), KEEPS = 'precision highp float;flat in vec4 vOut;out vec4 o;void main(){o=vOut;}'
// #endregion
// Through the lens “Drawing”, the finest body is red and the simplest one blue, as with everything else.
const LOOKS = { forms: 'ramp(told_.x)', regions: 'some(floor(vData.x)+3.)' }
const member = (text, lane) => text.replace('PENNED', () => PENNED).replace('LUCK', () => lane ? LUCKY.replace('vec4 lucky', () => 'uniform float many_;vec4 lucky') : 'in vec4 luck,rowA,rowB,rowC,rowD;').replace('region_of,many_,', lane ? 'region_of,' : 'region_of,many_,').replace('MEMBER', lane ? 'luck=lucky(mod(first_+skip_*float(gl_InstanceID),many_));' : '')
// #endregion

// ---------------------------------------------------------------- a throng in a picture

const STILL = new T.Camera()
// Under which name does the journal know them? Usually it is the name of the throng without its s.
const PAGES = { lanterns: 'lampbearer', midges: 'midge' }
// How low, how high and how wide is a body of size 1?
const measured = ({ position: P }) => { let low = Infinity, high = -Infinity, wide = 0; for (let i = 0; i < P.length; i += 3) { low = Math.min(low, P[i + 1]); high = Math.max(high, P[i + 1]); wide = Math.max(wide, Math.hypot(P[i], P[i + 2])) } return [low, high, wide] }

// #region throng
// new Throng(stage, { name, bodies: [near, far], many, motion, region, uniforms, ways, luck, casts })
//   bodies   what bodyOf() has made, the finest one first. choose(k) says which of them is drawn
//   many     how many of them there are. amount: which share of them is there now
//   region   the number of the region whose colors they wear
//   ways     rows of points [x, y, z, w] that the motion may read with way(k, u)
//   lane     true: their numbers go along a way, and tend() is told { first, count }, those who are near, and skip: from far away only every third one is drawn, and larger
//   body     false: this one is no figure (in the dark look, whoever is one becomes a filled shape from some meters on)
//   rows     for whoever is moved by the processor: how many lists of four numbers each there are for everybody (rowA, rowB, rowC, rowD). put(lists, form) hands them over for every picture
// The card knows only one list of paints for all the forms of a body. A simpler form often needs fewer of them, and then it has counted them in another way: without this, a man in a coat had white hair and no eyes for whoever stood farther away than seven meters.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export function agreed(bodies) {
  if (bodies.every(b => b.paints.every((p, k) => same(p, bodies[0].paints[k])))) return bodies
  const paints = [...bodies[0].paints], out = bodies.map(b => { const to = b.paints.map((p, k) => { if (same(p, paints[k])) return k; const i = paints.findIndex(q => same(p, q)); return i < 0 ? paints.push(p) - 1 : i }); return { ...b, paints, dye: b.dye.map(d => to[d] ?? d) } })
  if (paints.length > 8) fail('E612', `the forms of this body have ${paints.length} paints together, and there is room for 8`, 'Let the simple form wear the same as the fine one.'); return out
}
export class Throng {
  constructor(stage, { name, bodies: forms, many, motion, region = 0, uniforms = {}, ways = null, luck = null, casts = true, rows = false, lane = false, body = true }) {
    const bodies = agreed(forms)
    Object.assign(this, { stage, name, bodies, many, motion, region, casts, lane, body, form: 0, on: true, amount: 1 }); this.graph = stage.graph
    const others = stage.others ??= new Set(); this.number = 0; while ([...others].some(o => o.number === this.number)) this.number++; others.add(this); this.who = bodies.map(() => uni(0)); this.told = bodies.map((_, k) => uni(new T.Vector3(bodies.length > 1 ? 5 * k / (bodies.length - 1) : 0, 0, 0))); this.slots = bodies.map(() => []); this.known = new Map()
    this.map = ways && new T.DataTexture(Float32Array.from(ways.flat(2)), ways[0].length, ways.length, T.RGBAFormat, T.FloatType); if (this.map) { this.map.minFilter = this.map.magFilter = T.NearestFilter; this.map.needsUpdate = true }
    this.U = { ...stage.U, region_of: uni(region), many_: uni(many), fine_: uni(0), gone_: uni(1e6), hour_: uni(12), guest_: uni(new T.Vector3(1e6, 0, 1e6)), lit_: uni(new T.Vector3()), dyes: uni(Array.from({ length: 24 }, () => new T.Vector3())), hows: uni(Array.from({ length: 8 }, () => new T.Vector4())), heights: uni(null), sheet: uni(new T.Vector4()), ways_: uni(this.map), ...Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, uni(v)])) }
    const own = luck && !rows && new T.InstancedBufferAttribute(luck, 4); this.luck = luck; this.first = bodies.map(() => uni(0)); this.skip = bodies.map(() => uni(1)); this.sizes = bodies.map(() => 0)
    // Each body has lists of its own, so that whoever is near can wear the fine one while the others wear a simple one.
    this.lists = rows ? bodies.map(() => ['rowA', 'rowB', 'rowC', 'rowD'].slice(0, +rows).concat(luck ? 'luck' : []).map(n => [n, new T.InstancedBufferAttribute(new Float32Array(4 * many), 4).setUsage(T.DynamicDrawUsage)])) : null
    this.meshes = bodies.map((b, k) => {
      const g = new T.InstancedBufferGeometry(); for (const [n, w] of [['position', 3], ['normal', 3], ['raw', 2], ['pace', 2], ['limb', 4], ['dye', 1]]) g.setAttribute(n + '_', new T.BufferAttribute(b[n], w)); g.setIndex(b.index); if (own) g.setAttribute('luck', own); for (const [n, a] of this.lists?.[k] ?? []) g.setAttribute(n, a); g.instanceCount = many
      const m = new T.Mesh(g, null); Object.assign(m, { frustumCulled: false, name: `${name} ${k}`, visible: false }); m.matrixAutoUpdate = false; return m
    })
    this.group = new T.Group(); this.group.name = 'throng ' + name; this.group.add(...this.meshes); stage.scene.add(this.group); this.shade = null
    // Whoever is gone from the picture leaves with the scene. The stage hides everything for a moment while it draws the shadows.
    let shown = true; this.ready = true; Object.defineProperty(this.group, 'visible', { get: () => shown && this.on && this.ready && stage.graph === this.graph, set: v => { shown = v } })
  }
  // What the processor has worked out: the lists, and form(i): which body does number i wear in this picture? 0 is the finest, and -1 means that nobody can see it.
  put(rows, form = () => 0) {
    const from = [...rows, this.luck].filter(Boolean); this.sizes = this.bodies.map(() => 0)
    for (let i = 0; i < this.many; i++) { const k = Math.min(form(i), this.bodies.length - 1); if (!(k >= 0)) continue; this.slots[k][this.sizes[k]] = i; const at = 4 * this.sizes[k]++; this.lists[k].forEach(([, a], r) => { const q = from[r], l = a.array; for (let c = 0; c < 4; c++) l[at + c] = q[4 * i + c] }) }
    this.lists.forEach((l, k) => { if (this.sizes[k]) for (const [, a] of l) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * this.sizes[k]); a.needsUpdate = true } })
  }
  // Where are those whom one can see in this picture, if the processor moves them? row(x, z, …) gets the first four numbers of each. For whoever wants to point at one of them (foodweb.js).
  each(row) { if (this.on && this.lists && !this.lane) this.lists.forEach((l, k) => { const { array: a } = l[0][1]; for (let i = 0; i < this.sizes[k]; i++) row(a[4 * i], a[4 * i + 1], a[4 * i + 2], a[4 * i + 3]) }) }
  // For every picture. t: seconds since the breath began (gone), the hour, and where the visitor stands.
  tend({ gone = 1e6, hour = 12, guest = null, form = 0, on = true, amount = 1, near = false, first = 0, count = 0, skip = 1 }) {
    const { stage, U } = this; this.on = on && amount > 0; if (!this.on) { for (const m of this.casters ?? []) m.visible = false; return } this.materials(); const land = stage.charted?.U; if (land) { U.heights.value = land.heights.value; U.sheet.value.copy(land.sheet.value) }
    U.gone_.value = gone; U.hour_.value = hour; if (guest) U.guest_.value.set(...guest); const n = Math.max(1, Math.round(this.many * Math.min(1, amount))); this.form = Math.min(form, this.meshes.length - 1); if (this.lane) this.sizes = [Math.min(count, n), Math.floor((n - Math.min(count, n)) / skip)]; else if (!this.lists) this.sizes = this.meshes.map((_, k) => k === this.form ? n : 0); if (this.lane) { this.first[0].value = first; this.first[1].value = (first + this.sizes[0]) % this.many; this.skip[1].value = skip } let before = THRONGS + 8192 * this.number; this.meshes.forEach((m, k) => { m.visible = this.sizes[k] > 0; m.geometry.instanceCount = this.sizes[k]; this.who[k].value = before; before += this.sizes[k] })
    // The colors of its region, at this hour.
    const pal = stage.palettes?.[Math.min(this.region, stage.palettes.length - 1)] ?? stage.palette; if (pal !== this.pal) { this.pal = pal; U.lit_.value.set(...color('light', pal)); this.bodies[0].paints.forEach((p, k) => { [color(p.tint, pal), p.shade !== undefined ? color(p.shade, pal) : shadowOf(p.tint, pal), color(p.fade ?? p.tint, pal)].forEach((c, i) => U.dyes.value[3 * k + i].set(...c)); U.hows.value[k].set(p.grain, typeof p.glow === 'number' ? p.glow : p.glow[0], typeof p.glow === 'number' ? 0 : p.glow[1] * (p.lit ? -1 : 1), MARKS[p.marks] + 32 * (stage.dark && this.body && !(typeof p.glow === 'number' ? p.glow : p.glow[0]) && !['white', 'bare'].includes(p.tone) ? FIGURE : toneOf(p.tone)) + 512 * darkerOf(p.darker ?? 0) + .25) }) }
    // Only whoever is near throws a shadow.
    const fine = this.lane || this.lists ? 0 : this.form; if (this.casts && near && stage.poured && this.sizes[fine]) { this.casters ??= ['sun', ...stage.dark ? ['lamp'] : []].map(k => { const m = new T.Mesh(this.meshes[fine].geometry, this.shade); m.frustumCulled = false; m.matrixAutoUpdate = false; stage.poured[k].add(m); return m }); for (const m of this.casters) { m.geometry = this.meshes[fine].geometry; m.material = this.shade; m.visible = this.group.visible } } else for (const m of this.casters ?? []) m.visible = false
  }
  // The light and the air of the place belong to the program, so it is written again when they change.
  materials() {
    const { stage } = this; if (this.from === stage.surface) return; this.from = stage.surface; for (const m of [...this.surfaces ?? [], this.shade]) m?.dispose(); const common = k => ({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...this.U, first_: this.first[k], skip_: this.skip[k], who_: this.who[k], told_: this.told[k] } }), marks = [...new Set(this.bodies.flatMap(b => b.paints.map(p => MARKS[p.marks] ?? 0)))], seen = pruned(onlyMarks(stage.seenAs?.(LOOKS[stage.lens]) ?? stage.surface.fragmentShader, marks)).replace('flat in vec4 vData;', 'flat in vec4 vData;flat in float vWho_;in float vFine_;').replace('outShape=vec4(pack(normalize((viewMatrix*vec4(n,0.)).xyz))', () => `outShape=vec4(pack(normalize(${BLANK}))`).replace('order>0.?order:vData.x', 'order>0.?order:vWho_')
    this.surfaces = this.meshes.map((m, k) => m.material = new T.ShaderMaterial({ ...common(k), vertexShader: DRAWN(this.motion, this.lane), fragmentShader: seen })); this.shade = new T.ShaderMaterial({ ...common(0), vertexShader: DEEP(this.motion, this.lane), fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}', colorWrite: false })
  }
  // The program of a crowd is long, and a card needs a moment for it. A page that is patient (stage.patient) lets it be made in the background, and until it is there nobody of this crowd is seen. So no picture has to wait when somebody appears for the first time. true: this one has just been asked for.
  asks(card, camera, scene) { this.materials(); if (this.wanted === this.from) return false; const want = this.wanted = this.from, done = () => { if (this.from === want) this.ready = true }; this.ready = false; card.compileAsync(this.group, camera, scene).then(done, done); return true }
  // #region ask
  // Let the card write down what it draws with body number k. The answer has four numbers for every corner of everybody, or, if one point each is enough, for everybody. Nobody should ask for this in every picture, because the page waits for the card.
  written(k, what) {
    const card = Stage.card, all = what < 3, from = this.meshes[k].geometry, corners = all ? this.bodies[k].limb.length / 4 : 1, cells = corners * this.sizes[k], wide = Math.min(2048, cells), high = Math.ceil(cells / wide), store = this.written_ ??= new Map(), key = `${k} ${all}`
    if (!store.has(key)) { const g = new T.InstancedBufferGeometry(); for (const [n, a] of Object.entries(from.attributes)) g.setAttribute(n, all || a.isInstancedBufferAttribute ? a : new T.BufferAttribute(n === 'normal_' ? Float32Array.of(0, 1, 0) : new Float32Array(a.itemSize), a.itemSize)); g.setDrawRange(0, corners); store.set(key, g) }
    const m = this.writer ??= new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...this.U, first_: null, skip_: null, what_: uni(0), corners_: uni(1), table_: uni(new T.Vector2()) }, vertexShader: WRITES(this.motion, this.lane), fragmentShader: KEEPS, depthTest: false, depthWrite: false, blending: T.NoBlending })
    Object.assign(m.uniforms, { first_: this.first[k], skip_: this.skip[k] }); m.uniforms.what_.value = what; m.uniforms.corners_.value = corners; m.uniforms.table_.value.set(wide, high); m.uniformsNeedUpdate = true
    const g = store.get(key), points = new T.Points(g, m), scene = new T.Scene(), table = new T.WebGLRenderTarget(wide, high, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }), out = new Float32Array(4 * wide * high); g.instanceCount = this.sizes[k]; points.frustumCulled = false; scene.add(points)
    const was = card.getRenderTarget(), color_ = card.getClearColor(new T.Color()), alpha = card.getClearAlpha(), auto = card.autoClear; card.setRenderTarget(table); card.setClearColor(0, 0); card.autoClear = true; card.render(scene, STILL); card.readRenderTargetPixels(table, 0, 0, wide, high, out); card.setRenderTarget(was); card.setClearColor(color_, alpha); card.autoClear = auto; table.dispose(); return out
  }
  // Where is everybody who is drawn now? Four numbers each: x, y, z and the size. size 0: nobody is there. It is asked at most ten times in a second.
  where() { const now = performance.now(); if (this.asked_ && now - this.asked_.at < 100) return this.asked_.list; const list = []; if (this.on && this.group.visible) this.sizes.forEach((n, k) => { if (n) list.push(...this.written(k, 3).subarray(0, 4 * n)) }); this.asked_ = { at: now, list }; return list }
  // What one of them is called.
  get kind() { return PAGES[this.name] ?? this.name.replace(/s$/, '') }
  // Who is number slot of all that are drawn now? Somebody who can be asked like a plant (glance.js): what he is called, where he stands, and how large he is.
  member(slot) {
    let k = 0, j = slot; while (k < this.sizes.length && j >= this.sizes[k]) j -= this.sizes[k++]; if (k >= this.sizes.length) return null; const i = this.lane ? Math.floor((this.first[k].value + this.skip[k].value * j) % this.many) : this.lists ? this.slots[k][j] : j, throng = this
    if (!this.known.has(i)) { const name = this.kind, b = this.bodies[0], [low, high, wide] = this.tall ??= measured(b); this.known.set(i, { grown: true, throng: this, name, kind: name, layer: null, row: i, region: null, up: null, path: `/${this.name}#${i}`, slot, low, high, wide, get matrix() { const w = throng.where(), q = 4 * this.slot, s = w[q + 3] || 1; return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, w[q] ?? 0, w[q + 1] ?? -500, w[q + 2] ?? 0, 1] } }) }
    const it = this.known.get(i); it.slot = slot; return it
  }
  // All of them as triangles, for true light (trace.js). Whoever wears the same paint, is equally fresh and glows equally strongly becomes one thing.
  solids([ex, , ez], reach = 140) {
    if (!this.on || !this.group.visible) return []; const out = [], { paints } = this.bodies[0], [P_, D] = [this.pal, this.U.dyes.value]; if (!P_) return out; const lit = this.U.lit_.value
    this.bodies.forEach((b, k) => {
      const many = this.sizes[k]; if (!many) return; const corners = b.limb.length / 4, [P, N, C] = [0, 1, 2].map(w => this.written(k, w)), I = b.index, groups = new Map()
      for (let i = 0; i < many; i++) { const o = 4 * i * corners; if (!(C[o + 3] > 0) || Math.hypot(P[o] - ex, P[o + 2] - ez) > reach) continue
        const fresh = Math.round(3 * Math.max(0, Math.min(1, C[o]))), glow = Math.round(4 * Math.max(0, Math.min(1.5, C[o + 1])))
        for (let t = 0; t < I.length; t += 3) {
          const p = o + 4 * I[t], q = o + 4 * I[t + 1], r = o + 4 * I[t + 2], ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2]; if (!(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-9)) continue
          const dye = Math.round(P[p + 3]) - 1, key = dye * 64 + fresh * 8 + glow; (groups.get(key) ?? groups.set(key, []).get(key)).push(i, I[t], I[t + 1], I[t + 2])
        }
      }
      for (const [key, list] of groups) {
        const dye = key >> 6, fresh = (key >> 3 & 7) / 3, beat = (key & 7) / 4, paint = paints[dye] ?? paints[0], n = list.length / 4 * 3, data = { position: new Float32Array(3 * n), normal: new Float32Array(3 * n), along: new Float32Array(n), across: new Float32Array(n), pace: new Float32Array(2 * n), index: Uint32Array.from({ length: n }, (_, i) => i) }; let v = 0
        for (let t = 0; t < list.length; t += 4) for (let c = 1; c < 4; c++, v++) { const e = list[t + c], o = 4 * (list[t] * corners + e), size = N[o + 3] || 1; for (let a = 0; a < 3; a++) { data.position[3 * v + a] = P[o + a]; data.normal[3 * v + a] = N[o + a] } data.along[v] = b.raw[2 * e]; data.across[v] = b.raw[2 * e + 1]; data.pace[2 * v] = b.pace[2 * e] / size; data.pace[2 * v + 1] = b.pace[2 * e + 1] / size }
        // The same colors as on the card: whoever glows takes the color of light, and whoever is fresh that of its tips.
        const [grain, always, moves, look] = this.U.hows.value[dye].toArray(), on = moves < 0 ? Math.min(1, beat) : 0, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), L = lit.toArray(), [tint, shade, tip] = [0, 1, 2].map(c => D[3 * dye + c].toArray()), tipped = mixed(tip, L, on)
        out.push({ mesh: data, paint, row: { m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], tint: mixed(mixed(tint, L, on), tip, fresh), shade: mixed(shade, L, .8 * on), tip: tipped, id: .05 + .9 * ((key * .6180339887) % 1), glow: always + Math.abs(moves) * beat, grain, look } })
      }
    }); return out
  }
  // #endregion
  get cost() { return this.on && this.group.visible ? { triangles: this.bodies.reduce((q, b, k) => q + b.triangles * this.sizes[k], 0), orders: this.sizes.filter(n => n).length } : { triangles: 0, orders: 0 } }
  dispose() { this.stage.others?.delete(this); this.writer?.dispose(); for (const g of this.written_?.values() ?? []) g.dispose(); for (const m of this.casters ?? []) m.removeFromParent(); this.group.removeFromParent(); for (const m of this.meshes) m.geometry.dispose(); for (const m of [...this.surfaces ?? [], this.shade, this.map]) m?.dispose() }
}
// #endregion
