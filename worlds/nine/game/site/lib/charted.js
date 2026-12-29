// A chart on the card. The heights lie there as a picture, and the land is drawn in pieces of 16 by 16 cells, fine ones near the eye and coarse ones far away (chart.js decides which). All pieces together are one order.
// Every pixel of the land asks the tables which way the ground faces, how trodden and how wet it is, and to which region it belongs. So these things look the same, whatever the size of the cells.
import * as T from '../vendor/three.module.min.js'
import { FINE } from './cast.js'
import { TILE } from './chart.js'
import { sidesOf } from './thicket.js'
import { SOILS, ROCKS, LAID, groundOf, drawnFor } from './soils.js'
import { color, NAMES } from './palettes.js'
import { lanesOf, LANES } from './lanes.js'
import { onlyMarks, pruned } from './press.js'

const uni = value => ({ value })

// ---------------------------------------------------------------- what all new surfaces share

// #region grains
// Noise from a picture. The usual noise works out four random numbers for every question, and a pixel of the land asks forty times. Here the numbers were drawn once, and the card mixes four neighbors by itself.
let grains = null
export const grainsOf = () => grains ??= (() => {
  const n = 256, data = new Uint8Array(4 * n * n); let s = 0x2545f491; for (let i = 0; i < data.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; data[i] = s >>> 24 }
  const t = new T.DataTexture(data, n, n, T.RGBAFormat, T.UnsignedByteType, undefined, T.RepeatWrapping, T.RepeatWrapping); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t
})()
export const QUICK = `uniform highp sampler2D grains;
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(grains,(i+f+.5)/256.,0.).r;}
vec4 dots(vec2 i){return texelFetch(grains,ivec2(floor(i))&255,0);}`
export const quick = text => text.includes('sampler2D grains;') ? text : text.replace(/float noise\(vec2 p\)\{[^\n]*\}/, () => QUICK)
// #endregion

// #region colored
// The marks of a surface name colors, such as c_moss. In a place with regions these names mean the colors of the region that the surface belongs to. more: functions that shall see them, too.
// The light, the air and the water of a picture go on using the colors of the region where the eye is. With several soils and a single palette (biotope.js), all of them take their colors from that one.
export const colored = (text, { more = '', first = '' } = {}) => text
  .replace('void main(){', () => `uniform highp sampler2D colorsOf;float region_;vec3 own_(int i){return texelFetch(colorsOf,ivec2(i,min(int(region_+.5),textureSize(colorsOf,0).y-1)),0).rgb;}\n${NAMES.map((n, i) => `#define c_${n} own_(${i})`).join('\n')}\n${more}\nvoid main(){\n  ${first}`)
  .replace('  // #region light\n', () => `${NAMES.map(n => `#undef c_${n}`).join('\n')}\n  // #region light\n`)
// #endregion

// #region lens
// Through a lens, every surface has one color, and light and ink stay as they are. color says which one, in the words of the card, or it is undefined for whatever the lens says nothing about.
const LOOKING = `
vec3 some(float n){return .52+.44*cos(6.28318*(fract(vec3(n*.61803,n*.61803+.33,n*.61803+.67))));}
vec3 ramp(float n){return n<.5?vec3(.95,.12,.05):n<1.5?vec3(1.,.36,.03):n<2.5?vec3(1.,.70,.06):n<3.5?vec3(.36,.72,.12):n<4.5?vec3(.04,.52,.36):n<5.5?vec3(.03,.32,.68):n<6.5?vec3(.14,.12,.62):vec3(.34,.10,.52);}
uniform vec3 told_;`
export const seenThrough = (text, lens, color) => !lens ? text : (text.includes('vec3 ramp(') ? text : text.replace('void main(){', () => `${LOOKING}\nvoid main(){`)).replace('  // #region light\n', () => `  {vec3 look_=${color ?? 'vec3(.55,.54,.50)'};tint=look_;shade=look_*.36;}\n  // #region light\n`)
// #endregion

// ---------------------------------------------------------------- programs

// #region corners
// Where does a corner of the land stand? A cell has two triangles, and each of its corners first looks at the heights of all four: the cell is cut along the diagonal whose ends differ less, so that the edge of a cliff
// does not turn into a saw. Corners that a larger cell would not have lie on its surface at first, and rise as one comes nearer.
const CORNERS = `
in vec4 corner;in vec4 tile;in float skirt;
uniform highp sampler2D heights;uniform vec4 sheet;
float high_(ivec2 p){return texelFetch(heights,clamp(p,ivec2(0),ivec2(int(sheet.w)-1)),0).r;}
float height_(ivec2 c,ivec2 from,int step_){
  ivec2 p=from+c*step_,odd=c&1;float y=high_(p);if(tile.w<=0.||odd.x+odd.y==0)return y;
  ivec2 d=odd*step_;float a=high_(p-d),b=high_(p+d);
  if(odd.x+odd.y==2){float e=high_(p+ivec2(d.x,-d.y)),f=high_(p+ivec2(-d.x,d.y));if(abs(e-f)<abs(a-b)){a=e;b=f;}}
  return mix(y,.5*(a+b),tile.w);
}
// A large piece at the rim is wider than what is left of the land. Its corners stop where the land ends. Otherwise the height of the rim would go on outside, as a flat hill that is not there.
vec2 spot_(ivec2 p){return sheet.xy+min(vec2(p),sheet.w-1.)*sheet.z;}
float cutting=0.;
vec3 landed(){
  ivec2 q=ivec2(corner.xy),from=ivec2(tile.xy);int step_=int(tile.z),k=int(corner.z);
  if(corner.w>.5){float y=height_(q,from,step_);return vec3(spot_(from+q*step_),y-(corner.w>1.5?skirt:0.)).xzy;}          // the skirt
  float a=height_(q,from,step_),b=height_(q+ivec2(1,0),from,step_),c=height_(q+ivec2(0,1),from,step_),d=height_(q+ivec2(1),from,step_);
  cutting=abs(b-c)<abs(a-d)?1.:0.;int at=cutting>.5?int[6](0,2,1,1,2,3)[k]:int[6](0,2,3,0,3,1)[k];
  return vec3(spot_(from+(q+ivec2(at&1,at>>1))*step_),at==0?a:at==1?b:at==2?c:d).xzy;
}`
const LANDED = `${CORNERS}
out vec3 vP;flat out float size_,cut_;
void main(){vP=landed();size_=tile.z;cut_=cutting;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`
// For the sun, the land lies a little lower than it is, and farther from the light: by as much as both pictures may be wrong there. Otherwise coarse cells far away would throw shadows on their own fine land.
const SUNK = `${CORNERS}
uniform vec3 stand,sunDir;uniform float slip;
void main(){vec3 p=landed();float d=distance(stand,p),low=slip*d*(1.+d/90.);p-=sunDir*low;p.y-=low;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
// The same for a lamp in somebody's hand, which is close, and shines from one point.
const LAMPED = `${CORNERS}
uniform vec3 stand;uniform vec4 torch;uniform float slip;
void main(){vec3 p=landed();vec3 to=torch.xyz-p;float d=length(to);p-=to/max(d,.05)*(.03+slip*d);p.y-=.02+slip*d;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
const DARK = 'precision highp float;out vec4 o;void main(){o=vec4(1.);}'
// The edges of the triangles, for whoever wants to see them: the lines of the grid, and in every cell the diagonal along which it is cut. Every size of cell has a color of its own.
const NETTED = `
vec3 netted(vec2 p){
  float wide=sheet.z*size_;vec2 c=(p-sheet.xy)/wide,q=fract(c),g=vec2(length(vec2(dFdx(c.x),dFdy(c.x))),length(vec2(dFdx(c.y),dFdy(c.y)))),e=min(q,1.-q)/max(g,1e-6);
  float slant=cut_>.5?q.x+q.y-1.:q.x-q.y,s=abs(slant)/max(length(vec2(dFdx(c.x)+(cut_>.5?1.:-1.)*dFdx(c.y),dFdy(c.x)+(cut_>.5?1.:-1.)*dFdy(c.y))),1e-6),many=1./max(max(g.x,g.y),1e-6),line=(1.-smoothstep(.45,1.25,min(min(e.x,e.y),s)))*smoothstep(2.,9.,many);          // cells of a few pixels would be all lines
  return mix(mix(ramp(log2(size_)+.35),vec3(1.,.97,.90),.45),vec3(.07,.06,.15),line);
}`
// Where the land is open, because a cave comes out there (holes), or wherever cut says so (chart.js), it is not drawn, and the sun goes through. A chart without both has the programs above.
const HOLES = 40, openOf = ({ holes, cut }) => holes.length || cut ? `uniform int holed;uniform vec4 holes[${2 * HOLES}];uniform float level;uniform vec3 holesAt;
bool away(vec3 p){vec2 far_=p.xz-holesAt.xy;if(dot(far_,far_)<holesAt.z)for(int i=0;i<holed;i++){vec4 a=holes[2*i],b=holes[2*i+1];vec2 d=b.xz-a.xz,q=p.xz-a.xz;float l=max(length(d),.01),s=dot(q,d)/(l*l),f=mix(a.y,b.y,s);if(abs(d.x*q.y-d.y*q.x)<a.w*l&&s*l>-.35&&(s-1.)*l<.35&&p.y>f+.07&&p.y<f+b.w)return true;}p.y+=level;
${cut ?? ''}
return false;}
` : ''
// The circle in which all holes lie: x, z, and its radius times itself. Most of the land lies outside of it, and does not have to ask them one by one.
const around_ = holes => { if (!holes.length) return [0, 0, 0]; const P = holes.flatMap(([x, , z, wide, u, , v]) => [[x, z, wide], [u, v, wide]]), x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return [x, z, Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z) + p[2] + 1)) ** 2] }
const sunken = t => t.replace('void main(){', 'out vec3 vP;void main(){vP=landed();'), PIERCED = open => `precision highp float;in vec3 vP;out vec4 o;${open}void main(){if(away(vP))discard;o=vec4(1.);}`
// #endregion

// #region land
// The program for a pixel is the one of all surfaces, with another drawing in place of the usual turf. Two soils and a rock belong to every region. A border between two regions is ragged: the place that is asked is moved by noise.
const TORN = 'vec2 q=p+(vec2(noise(p*.17),noise(p*.17+31.))-.5)*2.*ragged+(vec2(noise(p*1.1+9.),noise(p*1.1+47.))-.5)*.5*ragged;'
const ZONES = `
uniform highp sampler2D soils;uniform highp usampler2D zones;uniform highp sampler2D sheets;uniform vec4 sheet;uniform float ragged;
vec4 soil(int i){return texelFetch(soils,ivec2(i,int(region_+.5)),0);}
float zone(vec2 p){${TORN}
  return float(texelFetch(zones,clamp(ivec2(floor((q-sheet.xy)/sheet.z+.5)),ivec2(0),ivec2(int(sheet.w)-1)),0).r);
}
Soil soilOf(int i){vec4 a=soil(i);return Soil(a.rgb,soil(i+1).rgb,soil(i+2).rgb,a.a);}
`
// #region paged
// The rule of a page may stand in the place of the table (Card in melt.js). Then every pixel asks the rule, and a border between wood and sand is a border at any distance.
export const PAGED = card => `${Object.keys(card.numbers).map(n => `uniform float ${n};`).join('')}uniform highp sampler2D page_tables;uniform vec4 page_sheet;vec2 page_at;vec4 page_row;
#define corner page_corner
float corner(float i,float j){uint h=uint(int(i))*374761393u^uint(int(j))*668265263u;h=(h^h>>13)*1274126177u;return float(h^h>>16)/4294967295.;}
${card.text}
#undef corner
float zone(vec2 p){${TORN}
  page_at=q;page_row=texture(page_tables,(q-page_sheet.xy)/(page_sheet.z*page_sheet.w)+.5/page_sheet.w);return page_();
}
`
// #endregion
const LAND = `
  if(look==6.){
    vec2 g=vP.xz;vec2 gx=dFdx(g),gy=dFdy(g);float px=max(perPixel*.5,sqrt(length(gx)*length(gy))),pr=max(length(dFdx(vP)),length(dFdy(vP))),close=1.-smoothstep(9.,26.,length(eye-vP)),steep=1.-n.y,k=fbm(g*.9);
    vec4 s0=soil(0),s4=soil(4),r0=soil(6);vec3 stone_,stoned_,flat_=n;
    float where_=fbm(g/max(soil(5).a,.5)+region_*7.7),bare=smoothstep(.17,.27,steep+.10*(k-.5)),wet=vAt.y;bool other=where_>mix(.74,.30,s4.a)&&s4.a>.001;
    if(bare<.999)soil_(soilOf(other?3:0),g,px,close,steep,tint,shade,flat_,coat);
    if(bare>.001){vec3 across_=n;Rock r=Rock(r0.rgb,soil(7).rgb,soil(8).rgb,soil(9).rgb,r0.a);rock_(r,vP,max(pr*.7,1e-4),stone_,stoned_,across_);tint=mix(tint,stone_,bare);shade=mix(shade,stoned_,bare);n=normalize(mix(flat_,across_,bare));coat*=1.-bare;}else n=flat_;
    float damp=smoothstep(.30,.58,wet)*(1.-smoothstep(.60,.63,wet));tint=mix(tint,mix(tint*.62,shade,.25),damp);coat=max(coat,.35*damp*smoothstep(.50,.58,wet));
    // A trail: pale and trodden. Its border is as ragged as if somebody had cut it out by hand, a pen has gone along some parts of it, and outside there is a strip where the ground is bruised.
    vec4 way_=soil(10);float on_=clamp(vAt.x-1.,0.,1.)*(1.-bare),dust=0.;if(on_>.004){          // most of the land has none
    float worn=on_+.24*(noise(g*2.3+9.)-.5)+.13*(noise(g*7.+4.)-.5)+.07*(noise(g*21.)-.5)*seen(.06,px),line_=clamp(5.*px,.002,.2),ashore=1.-smoothstep(.58,.62,wet);dust=smoothstep(.43-line_,.43+line_,worn)*ashore;
    vec3 trod=mix(way_.rgb,mix(shade,way_.rgb,.5),.30*step(.62,noise(g*3.7+3.)));if(px<.07&&dust>0.){                                       // what lies on it: strokes, pebbles with a shadow, and in a wood some leaves. All of it fades before it is too small
      vec3 bare_=trod;vec4 q=strewn(g+4.,.37,.55,vec2(.30,.035),9.);if(q.w>0.&&abs(q.y)<1.-q.x*q.x)trod=mix(trod,shade,.42*seen(.024,px));
      q=strewn(g,.42,.34,vec2(.13,.10),8.);float r=length(q.xy),near_=seen(.10,px);if(q.w>0.&&r<1.35){float under=length(q.xy-vec2(.25,.30));if(under<1.05)trod=mix(trod,shade,.40);if(r<1.)trod=mix(mix(way_.rgb,s0.rgb,.30+.3*q.z),shade,max(.30*step(.35,q.y+.4*q.x),.85*inked((1.-r)*.045,px*.8)));}
      if(s0.a>1.5&&s0.a<2.5){q=strewn(g+1.3,.33,.30,vec2(.17,.36),12.);float w=.92*(1.-q.y*q.y)*(1.-.35*q.y);if(q.w>0.&&abs(q.x)<w)trod=mix(q.z<.4?soil(1).rgb:q.z<.75?c_stain:mix(soil(1).rgb,c_flower,.4),shade,.75*max(inked((w-abs(q.x))*.05,px*.8),.7*inked(abs(q.x)*.05,px*.5)));}
      trod=mix(bare_,trod,near_);
    }
    float bruised=smoothstep(.27-line_,.27+line_,worn+.18*(noise(g*11.+2.)-.5)*seen(.10,px))*step(.01,on_)*ashore,pen=(1.-smoothstep(.7,2.1,abs(worn-.43)/line_))*step(.36,noise(g*1.7+21.))*step(.01,on_)*ashore;
    tint=mix(tint,shade,.40*bruised*(1.-dust));tint=mix(tint,trod,dust*.94);tint=mix(tint,mix(shade,c_ink,.35),.72*pen);shade=mix(shade,mix(shade,way_.rgb,.35),dust*.7);n=normalize(mix(n,normalize(vN),dust*.8));}
    river=smoothstep(.605,.64,wet);bank=smoothstep(.55,.60,wet)*(1.-smoothstep(.615,.65,wet));
  }
`
// Land that somebody has built (gloom.js) has flat faces and sharp edges. The table only knows soft slopes, so there the triangle itself says which way it faces: up, or straight to one side.
const BLOCKS = 'vec3 face_=normalize(cross(dFdx(vP),dFdy(vP)));if(face_.y<0.)face_=-face_;float most_=max(face_.y,max(abs(face_.x),abs(face_.z)));if(most_>.93)vN=face_.y>.93?mix(vN,vec3(0.,1.,0.),step(.985,face_.y)):normalize(vec3(abs(face_.x)>abs(face_.z)?sign(face_.x):0.,.02,abs(face_.z)>=abs(face_.x)?sign(face_.z):0.));'
// Wet ground shows the sky, more of it the flatter one looks.
const COAT = `
  if(coat>0.){vec3 up=normalize(vN);float f=pow(1.-max(0.,dot(up,v)),2.);c=mix(c,skyColor(reflect(-v,normalize(up+.04*(vec3(noise(vP.xz*3.),0.,noise(vP.xz*3.+7.))-.5))))*(.55+.45*sun),coat*(.18+.62*f));}
`
// The same for the dark look: far lights of the hall stand in it, drawn out towards the eye.
const GLITTER = `
  if(coat>0.){smooth_=smoothstep(.6,.9,coat);vec3 r=reflect(-v,normalize(vec3(.05*(noise(vP.xz*2.1)-.5),1.,.05*(noise(vP.xz*2.1+7.)-.5))));float f=pow(1.-max(0.,v.y),2.);vec2 k=vec2(atan(r.x,r.z)*34.,asin(clamp(r.y,-1.,1.))*9.+.3*noise(vec2(vP.x*5.,vP.z*5.))),i=floor(k),e=abs(k-i-.5);float h=hash(i+3.),on=step(.955,h)*smoothstep(.34,.10,e.x)*smoothstep(.5,.1,e.y)*step(i.y,7.);
    c=mix(c,skyColor(r)*1.25*(1.+2.*sunPower),coat*(.30+.62*f));c+=coat*on*(h>.985?c_light:vec3(.7,.85,.95))*(.35+.6*f)*(1.-sunPower)*fract(h*91.);}
`
// needs: which drawings occur here, as two sets of numbers (soils.js, drawnFor). Without it, all of them are there.
const EVERY = { soils: new Set(Object.values(SOILS).map(s => s.way).filter(w => w < 20)), rocks: new Set(Object.values(ROCKS).map(r => r.way)) }
export function landed(text, { whole = false, open = '', holes = !!open, card = null, needs = EVERY } = {}) {
  const built = text.includes('uniform vec4 torch')
  const land = !built ? LAND : LAND.replace('soil_(soilOf(other?3:0),g,px,close,steep,tint,shade,flat_,coat);', '{Soil own_soil=soilOf(other?3:0);if(own_soil.way>11.5)floor_(own_soil,g,px,steep,tint,shade,flat_,coat);else soil_(own_soil,g,px,close,steep,tint,shade,flat_,coat);}')
    .replace('rock_(r,vP,max(pr*.7,1e-4),stone_,stoned_,across_);', 'if(r.way>3.5)side_(r,vP,max(pr*.7,1e-4),stone_,stoned_,across_);else rock_(r,vP,max(pr*.7,1e-4),stone_,stoned_,across_);')
    .replace('vec4 way_=soil(10);', 'vec4 way_=soil(10);bool laid_=way_.a>.5;').replace('float worn=on_+', 'float worn=(laid_?.34*on_:on_)+')
    .replace('river=smoothstep(.605,.64,wet);', 'if(laid_&&on_>0.||way_.a>3.5){vec4 lane_=lane(g);if(lane_.z>0.){float was_=soilGlow;soilGlow=0.;lay_(lane_,mod(way_.a,4.),way_.a>3.5,way_.rgb,s0.a>11.5?soil(1).rgb:c_mint,px,g,tint,shade,n,coat);if(soilGlow<=0.&&lane_.z-abs(lane_.y)<0.)soilGlow=was_;else dust=0.;}}if(soilGlow>0.&&dust<.5){glow=soilGlow;float share_=min(1.,1.6*soilGlow);tint=mix(tint,soilTint,share_);shade=mix(shade,soilTint*.5,share_);vTip=tint;}river=smoothstep(.605,.64,wet);')
  let t = quick(text).replace(/in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw,vPace;vec2 vAt;flat in vec4 vData;/, 'in vec3 vP;flat in float size_,cut_;vec3 vN,vTint,vShade,vTip,vLocal;vec2 vRaw,vPace,vAt;vec4 vData;')
  // Only one of the many marks is needed here. The card compiles a shorter program.
  const from = t.indexOf('  if(look==1.){'), to = t.indexOf('  // #region light\n'); t = `${t.slice(0, from)}  float coat=0.;\n${land}${t.slice(to)}`
  t = onlyMarks(t.replace(/ *if\(look!=6\.(?:&&look<18\.5)?&&vRaw\.y>5\.\)\{[\s\S]*?\n  \}\n/, ''), [6]).replace('  float rim=pow(', `${built ? GLITTER : COAT}  float rim=pow(`)
  if (whole) t = t.replace(/ *if\(abs\(mirror-1\.\)[^\n]*discard;[^\n]*\n/, '')
  return pruned(colored(t, { more: drawnFor(needs, built) + (built ? LANES : '') + (card ? ZONES.slice(0, ZONES.indexOf('float zone(')) + PAGED(card) + ZONES.slice(ZONES.indexOf('Soil soilOf(')) : ZONES) + open, first: `${holes ? 'if(away(vP))discard;' : ''}vec4 told=textureLod(sheets,(vP.xz-sheet.xy)/(sheet.z*sheet.w)+.5/sheet.w,0.);vN=normalize(vec3(told.x,sqrt(max(.0004,1.-dot(told.xy,told.xy))),told.y));${built ? BLOCKS : ''}vRaw=vec2(1.+told.z,told.w);vPace=vec2(0.);vData=vec4(.021,1.,0.,6.);region_=zone(vP.xz);vTint=vShade=vTip=vec3(.5);vLocal=vP;` }))
}
// #endregion

// ---------------------------------------------------------------- tables on the card

// #region tables
// Heights as they are, and beside them one picture with four numbers for each corner: how much the ground leans to the east and to the south, how trodden it is, and how wet. The card makes smaller copies of this second picture for what is far away.
const half = T.DataUtils.toHalfFloat
export function tablesOf(chart) {
  const { n, cell, height: H, trail, wet, region } = chart, data = new Uint16Array(4 * n * n), row = k => Math.min(n - 1, Math.max(0, k)), known = new Uint16Array(4097).map((_, i) => half(i / 2048 - 1)), quickly = v => known[Math.round((Math.min(1, Math.max(-1, v)) + 1) * 2048)]
  for (let j = 0, q = 0; j < n; j++) { const up = row(j - 1) * n, down = row(j + 1) * n, z = 1 / ((row(j + 1) - row(j - 1)) * cell); for (let i = 0; i < n; i++, q++) { const a = row(i - 1), b = row(i + 1), gx = (H[j * n + b] - H[j * n + a]) / ((b - a) * cell), gz = (H[down + i] - H[up + i]) * z, l = 1 / Math.sqrt(1 + gx * gx + gz * gz); data[4 * q] = quickly(-gx * l); data[4 * q + 1] = quickly(-gz * l); data[4 * q + 2] = trail ? quickly(trail[q]) : 0; data[4 * q + 3] = wet ? quickly(wet[q]) : 0 } }
  const heights = new T.DataTexture(H, n, n, T.RedFormat, T.FloatType), sheets = new T.DataTexture(data, n, n, T.RGBAFormat, T.HalfFloatType), zones = new T.DataTexture(region ?? new Uint8Array(n * n), n, n, T.RedIntegerFormat, T.UnsignedByteType)
  zones.internalFormat = 'R8UI'; zones.unpackAlignment = 1; for (const t of [heights, zones]) { t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true }
  sheets.minFilter = T.LinearMipmapLinearFilter; sheets.magFilter = T.LinearFilter; sheets.generateMipmaps = true; sheets.anisotropy = 4; sheets.needsUpdate = true; return { heights, sheets, zones }
}
// Up to four maps of a page in one picture. The card mixes between their corners, and makes smaller copies for what is far away.
function pictureOf(tables) {
  const { n } = tables[0], data = new Uint16Array(4 * n * n); tables.forEach(({ v }, c) => { for (let q = 0; q < v.length; q++) data[4 * q + c] = half(Math.min(65000, Math.max(-65000, v[q]))) })
  const t = new T.DataTexture(data, n, n, T.RGBAFormat, T.HalfFloatType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
// The soils of all regions: eleven colors for each, and in the fourth number of some of them which drawing it is.
export function soilsOf(grounds, palettes, old = null) {
  const wide = 11, n = grounds.length, data = old?.image.data.length === 4 * wide * n ? old.image.data : new Float32Array(4 * wide * n)
  grounds.forEach((g, r) => { const P = palettes[Math.min(r, palettes.length - 1)], put = (i, name, a = 0) => { data.set(color(name, P), 4 * (r * wide + i)); data[4 * (r * wide + i) + 3] = a }, { soil: s, patch: p, rock: q } = g
    put(0, s.tint, s.way); put(1, s.light); put(2, s.shade); put(3, p.tint, p.way); put(4, p.light, g.share); put(5, p.shade, g.size); put(6, q.tint, q.way); put(7, q.light); put(8, q.shade); put(9, q.stain); put(10, g.way.tint, LAID[g.way.kind] + (g.way.cable ? 4 : 0)) })
  if (data === old?.image.data) { old.needsUpdate = true; return old } old?.dispose(); const t = new T.DataTexture(data, wide, n, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t
}
// #endregion

// The corners of one piece: six for each of its 256 cells, and six for each of the 64 parts of its skirt. corner: which cell, which of its corners, and 1 or 2 on the skirt, above or below.
let pieceOf = null
const cornersOf = () => pieceOf ??= (() => {
  const list = []; for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) for (let k = 0; k < 6; k++) list.push(i, j, k, 0)
  const edge = (i, j, di, dj) => { for (const [s, d] of [[0, 1], [0, 2], [1, 1], [1, 1], [0, 2], [1, 2]]) list.push(i + s * di, j + s * dj, 0, d) }
  for (let k = 0; k < TILE; k++) { edge(k, 0, 1, 0); edge(k, TILE, 1, 0); edge(0, k, 0, 1); edge(TILE, k, 0, 1) }
  return new T.BufferAttribute(Uint8Array.from(list), 4)
})()

// So many pixels may the drawn land lie beside the true one, for the picture and for the sun.
const WRONG = { eye: 2.6, sun: 6, lamp: 5 }
// The program for the land as a lens shows it: its regions, the size of its cells, its pieces, or the net of its triangles. Without a lens, it is the usual one.
const LENSES = { regions: 'some(region_+3.)', forms: 'mix(ramp(log2(size_)),vec3(.6),.35)', cells: 'mix(ramp(log2(size_)),vec3(.6),.35)*(.7+.3*step(.5,fract((vP.x-sheet.x)/(sheet.z*16.*size_)*.5)))', net: 'netted(vP.xz)' }
export const seenLand = (bare, { whole = false, open = '', lens = null, card = null, needs = EVERY } = {}) => seenThrough(landed(bare, { whole, card, needs, open: open + (lens === 'net' ? `${LOOKING}${NETTED}` : ''), holes: !!open }), lens, LENSES[lens])
// All soils of a built world. A floor needs six or seven of them, and the next floor others. So the program knows all of them from the beginning, and one program does for every floor.
// A look may bring soils of its own (ninetynine.js, it says so with exact_). Then the land knows these, and of all others only those that somebody has asked for.
const BUILT_SOILS = Object.values(SOILS).map(s => s.way).filter(w => w > 11 && w < 20), QUIET_SOILS = Object.values(SOILS).map(s => s.way).filter(w => w > 19)
const needsOf = (list = [], bare = '') => { const own = bare.includes('float exact_='); return { soils: new Set([...own ? QUIET_SOILS : BUILT_SOILS, ...list.flatMap(g => [g.soil.way, g.patch.way])]), rocks: new Set([...own ? [] : [ROCKS.facade.way], ...list.map(g => g.rock.way)]) } }
// The programs of such a land, as pairs of texts for corners and faces, before there is a land (foresee.js).
export const landTexts = (bare, cut) => [[LANDED, seenLand(bare, { whole: true, open: openOf({ holes: [], cut }), needs: needsOf([], bare) })]]
// #region charted
// The land of one stage, drawn from its chart.
export class Charted {
  constructor(stage, chart) {
    this.stage = stage; this.chart = chart.finish(); this.tables = tablesOf(chart); this.meshes = {}; this.last = {}; this.sun = new T.Scene(); this.lamp = new T.Scene(); this.group = new T.Group(); for (const s of [this.sun, this.lamp]) s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false
    this.U = { ...stage.U, colorsOf: stage.looks.colors, grains: uni(grainsOf()), heights: uni(this.tables.heights), holed: uni(Math.min(HOLES, chart.holes.length)), level: uni(chart.level), holesAt: uni(new T.Vector3(...around_(chart.holes))), holes: uni(Array.from({ length: 2 * HOLES }, (_, i) => { const [x, y, z, wide, u, v, w, high, low = 0] = chart.holes[i >> 1] ?? Array(8).fill(0); return i % 2 ? new T.Vector4(u, v - low, w, high + low) : new T.Vector4(x, y - low, z, wide) })), sheets: uni(this.tables.sheets), zones: uni(this.tables.zones), soils: uni(null), sheet: uni(new T.Vector4(chart.x0, chart.z0, chart.cell, chart.n)), ragged: uni(5), stand: uni(new T.Vector3()), slip: uni(0), told_: uni(new T.Vector3()) }
    const { region } = chart.wishes; this.card = region?.text ? region : null; if (this.card) this.follow()
    if (stage.dark) { const { map, at } = lanesOf(stage.dark.ways?.() ?? [], chart); Object.assign(this.U, { lanes: uni(map), lanesAt: uni(at) }); this.tables.lanes = map }
    this.common = { glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.U }; this.open = openOf(chart); const shade = text => new T.ShaderMaterial({ ...this.common, vertexShader: this.open ? sunken(text) : text, fragmentShader: this.open ? PIERCED(this.open) : DARK, colorWrite: false }); this.shade = shade(SUNK); if (stage.dark) this.shadeOfLamp = shade(LAMPED); stage.scene.add(this.group)
  }
  materials() {
    const { bare, lens } = this.stage; if (this.from === bare && this.lens === lens && this.drawn === this.needs) return; this.from = bare; this.lens = lens; this.drawn = this.needs; this.surface?.dispose(); this.mirrored?.dispose()
    const make = whole => new T.ShaderMaterial({ ...this.common, vertexShader: LANDED, fragmentShader: seenLand(bare, { whole, open: this.open, lens, card: this.card, ...this.needs && { needs: this.needs } }) })
    this.surface = make(true); this.mirrored = this.stage.dark ? this.surface : make(false); for (const k of ['eye', 'mirror']) if (this.meshes[k]) this.meshes[k].material = k === 'eye' ? this.surface : this.mirrored
  }
  // Other tables of the same land: the programs stay, and only the numbers go to the card again.
  // Only if the ground asks another rule than before, a new program is needed. Then the answer is false.
  renew(chart) {
    const { U, tables: old } = this, { region } = chart.wishes; if ((region?.text ? region : null) !== this.card) return false; this.chart = chart.finish(); this.tables = { ...tablesOf(chart), ...old.lanes && { lanes: old.lanes } }; for (const t of Object.values(old)) if (t !== old.lanes) t.dispose(); this.last = {}
    U.heights.value = this.tables.heights; U.sheets.value = this.tables.sheets; U.zones.value = this.tables.zones; U.sheet.value.set(chart.x0, chart.z0, chart.cell, chart.n); return true
  }
  // The page has changed: send its params, and its tables only if they are others. The table of regions is for everybody who is not on the card, such as a tree that wants to know its colors.
  follow() {
    const { card, U } = this; this.seen = card.version; for (const n in card.numbers) (U[n] ??= uni(0)).value = card.numbers[n]; Object.defineProperty(this.chart, 'region', { get: () => card.v, configurable: true })
    if (this.taken && this.taken.every((t, i) => t === card.tables[i])) return; this.taken = card.tables; const [first] = card.tables; U.page_tables?.value?.dispose(); (U.page_tables ??= uni(null)).value = first ? pictureOf(card.tables) : null; (U.page_sheet ??= uni(new T.Vector4())).value.set(first ? -first.size / 2 : 0, first ? -first.size / 2 : 0, first?.cell ?? 1, first?.n ?? 1)
  }
  // The colors of the soils are written again when a palette has changed. Without regions, there is one kind of ground everywhere.
  dress(regions, palettes, key, soils = null) {
    if (this.card && this.card.version !== this.seen) this.follow(); for (const [n, f] of this.card?.moving ?? []) if (n in this.U) this.U[n].value = f({ t: this.stage.time }); if (this.stage.dark && this.asked !== (regions ?? soils)) { this.asked = regions ?? soils; const list = (this.asked?.list ?? []).map(r => groundOf(r.ground)); this.needs = list.length ? needsOf(list, this.stage.bare) : undefined } this.materials(); this.stage.looks.write(palettes, key); this.U.ragged.value = (regions ?? soils)?.ragged ?? 0; if (this.key === key && this.of === (regions ?? soils)) return; this.key = key; this.of = regions ?? soils
    const [tint, shade, rock] = this.stage.settings.tint          // without regions, the ground has the colors that .ground() has got, or the usual ones
    this.U.soils.value = soilsOf(((regions ?? soils)?.list ?? [{ ground: { soil: { kind: 'turf', tint, shade }, rock: { kind: 'beds', tint: rock } } }]).map(r => groundOf(r.ground)), palettes, this.U.soils.value)
  }
  // Which pieces does this camera need? As in planted.js, the last choice is kept until the eye has moved a little.
  choose(camera, pass, h) {
    const { stage } = this, quality = stage.constructor.fine, { position: eye } = stage.stand, was = this.last[pass], e = camera.matrixWorld.elements, p = camera.projectionMatrix.elements, ratio = stage.pixelAt(h) / FINE / quality
    if (pass === 'sun' || pass === 'lamp') { this.U.stand.value.copy(eye); this.U.slip.value = FINE * ratio * (WRONG[pass] + WRONG.eye) }
    const same = was && Math.abs(ratio / was.ratio - 1) < .02 && Math.hypot(eye.x - was.eye[0], eye.y - was.eye[1], eye.z - was.eye[2]) < .4 && Math.hypot(e[12] - was.at[0], e[13] - was.at[1], e[14] - was.at[2]) < .5 && e[8] * was.back[0] + e[9] * was.back[1] + e[10] * was.back[2] > .9997 && Math.abs(p[0] - was.p[0]) + Math.abs(p[5] - was.p[1]) < 1e-3
    if (!same) {
      const all = this.chart.pieces({ planes: sidesOf(VIEW.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements), eye: [eye.x, eye.y, eye.z], ratio, pixels: WRONG[pass] ?? 6 }), list = pass === 'eye' || pass === 'mirror' ? this.chart.nearFirst(all, [eye.x, eye.y, eye.z]) : all, n = list.length / 5, m = this.meshes[pass] ??= this.meshFor(pass)
      if (n > m.room || !m.rows) { m.room = Math.ceil(n * 1.5) + 16; m.geometry.dispose(); delete m.geometry._maxInstanceCount; m.rows = new T.InstancedInterleavedBuffer(new Float32Array(5 * m.room), 5, 1); m.rows.setUsage(T.DynamicDrawUsage); m.geometry.setAttribute('tile', new T.InterleavedBufferAttribute(m.rows, 4, 0)); m.geometry.setAttribute('skirt', new T.InterleavedBufferAttribute(m.rows, 1, 4)) }
      m.rows.array.set(list); m.rows.clearUpdateRanges(); m.rows.addUpdateRange(0, list.length); m.rows.needsUpdate = true; m.geometry.instanceCount = n
      this.last[pass] = { n, ratio, eye: [eye.x, eye.y, eye.z], at: [e[12], e[13], e[14]], back: [e[8], e[9], e[10]], p: [p[0], p[5]] }
    }
    for (const k in this.meshes) this.meshes[k].visible = k === pass; const { n } = this.last[pass]; return { triangles: n * cornersOf().count / 3, orders: n ? 1 : 0 }
  }
  meshFor(pass) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('corner', cornersOf()); g.setDrawRange(0, cornersOf().count);          // three.js would look for positions to count the corners
    this.materials(); const m = new T.Mesh(g, pass === 'sun' ? this.shade : pass === 'lamp' ? this.shadeOfLamp : pass === 'eye' ? this.surface : this.mirrored); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.room = 0; m.renderOrder = -4; (this[pass] ?? this.group).add(m); return m
  }
  rest() { for (const m of Object.values(this.meshes)) m.geometry.dispose() }
  dispose() { this.rest(); for (const m of [this.surface, this.mirrored, this.shade, this.shadeOfLamp]) m?.dispose(); for (const t of [...Object.values(this.tables), this.U.soils.value, this.U.page_tables?.value]) t?.dispose(); this.stage.scene.remove(this.group) }
}
// #endregion
const VIEW = new T.Matrix4()
