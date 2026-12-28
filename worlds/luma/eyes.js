import * as T from '../vendor/three.module.min.js'
import { Stage, hidden, torn } from '../lib/stage.js'
import { binocular } from './binocular.js'
export { lens, carry } from './binocular.js'

const uni = value => ({ value }), v1 = new T.Vector3(), c1 = new T.Color(), GRAY = new T.Color(.5, .5, .5)
// ---------------------------------------------------------------- other programs than for a book

// Smooth random numbers. The library works out four of them and blends them, for each question. Here they come out of a table that holds the same numbers for the
// places 0 to 255, and the part of the chip that reads pictures blends them. After 256 places they come again.
const TABLE = 256, NOISE = /float noise\(vec2 p\)\{[^}]*\}/
let table
const fract = v => v - Math.floor(v), hash = (x, y) => { let a = fract(x * .1031), b = fract(y * .1031), c = fract(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c) }
const numbers = () => table ??= Object.assign(new T.DataTexture(Uint16Array.from({ length: TABLE * TABLE }, (_, i) => T.DataUtils.toHalfFloat(hash(i % TABLE, Math.floor(i / TABLE)))), TABLE, TABLE, T.RedFormat, T.HalfFloatType, undefined, T.RepeatWrapping, T.RepeatWrapping, T.LinearFilter, T.LinearFilter), { needsUpdate: true })
// What follows the display and not the world: outlines that tremble, strokes that sway, and dots in the shade of the ground. Such marks would slide over everything
// when the head moves, and each eye would see them somewhere else.
const TIES = [
  [/vec2 wob=[^;]*;/, 'const vec2 wob=vec2(0.);'],
  [/float thick=nib\*pen\.x\*\([^;]*;/, 'float thick=nib*pen.x;'],
  [/way>2\.5&&way<5\.5\)mark=stroked\(\.41\*pow\(t,1\.7\)/, 'way>2.5&&way<5.5||way>8.5)mark=stroked(.41*pow(way>8.5?.85*t:t,1.7)'],
  [/float wide=-\(viewMatrix\*vec4\(vP,1\.\)\)\.z\*perPixel/, 'float wide=length(vP-eye)*perPixel'],                    // how many strokes there are must not depend on where the head points
  [/noise\(gl_FragCoord\.xy \/ \(gap \* 7\.\)\)/, 'noise(vec2(u, w) * 11.)'],
]

// The dark corners ask twelve places around every pixel how far away they are. A picture of half the size that holds nothing else answers much faster. Its pixels
// are every second one of the large picture, so a place is moved to the middle of the pixel that was kept.
const CORNERS = [/vec2 u=xy\+vec2\(cos\(a\),sin\(a\)\)\*r\*reach\*vec2\(size\.y\/size\.x,1\.\);\s*vec3 q=where\(u,texture\(shapes,u\)\.w\)-p;/,
  'ivec2 m=ivec2(clamp(xy+vec2(cos(a),sin(a))*r*reach*vec2(size.y/size.x,1.),0.,.9999)*vec2(textureSize(small,0)));vec3 q=where((vec2(m*2)+.5)/size,texelFetch(small,m,0).r)-p;']

// Both eyes see nearly the same, so the right one takes most of its picture from the left one, with outlines and strokes. The eyes lie side by side and look in the same
// direction. So what the right one sees at some distance is in the same row of the left picture, `across` / distance pixels farther to the right.
//   Near, up to `reach` meters: the right eye knows its own distances. If the left one sees something at the same distance there, it is the same place. If not, something
//   hides it from the left eye. That is a gap, and it is drawn as usual.
//   Far: the pictures differ by a pixel or two, and the right eye draws nothing of its own. The left picture tells how far away things are, and there are only a few
//   places to ask. Where something near hides the distance from the left eye, the strip is filled with what lies beside it, turned over so that no streaks appear.
// Each picture has its own pixels, so what is taken lies between two of them. Light, glass and motes have a distance of their own. Where one of the two pictures has them,
// the color from before they were drawn is taken, and the right eye draws its own light and its own lines over it.
// What is taken gets a depth a little nearer than its surface. So the card leaves these surfaces out before it works out a color. If the pen has already drawn there, the
// alpha is 8 higher than any glow, and the pen leaves it as it is.
const FOUND = 8, TAKE = `precision highp float;layout(location=0) out vec4 color;layout(location=1) out vec4 shape;layout(location=2) out vec4 hint;
uniform highp sampler2D depths,touched,inked,before,after,shapes;uniform sampler2D hints;uniform float across,reach;uniform vec2 lens;
float at(int x,int y){return texelFetch(shapes,ivec2(x,y),0).w;}
float shift(float z){return z>500.?0.:across/z;}
bool open(ivec2 p){vec3 d=abs(texelFetch(before,p,0).rgb-texelFetch(after,p,0).rgb);return max(d.x,max(d.y,d.z))<.002;}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),size=textureSize(shapes,0);float d=texelFetch(depths,p,0).r,z=lens.x*lens.y/(lens.y-d*(lens.y-lens.x)),slack=.006*z+.01;bool near=z<reach;int q=p.x;
  color=shape=hint=vec4(0.);gl_FragDepth=d;
  if(!near){
    // Whatever is moved by k pixels lands here. The largest k belongs to the nearest thing, so that one is asked first. Otherwise thin branches would be lost in front of the sky.
    bool found=false;for(int k=int(shift(reach)+1.);k>=0;k--){if(p.x+k>=size.x)continue;float w=at(p.x+k,p.y);if(w>=reach*.9&&abs(shift(w)-float(k))<=.5){z=w;q=p.x+k;found=true;break;}}
    if(!found){                                         // hidden from the left eye
      int e=0;for(int k=1;k<=64;k++){if(q+k<size.x&&at(q+k,p.y)>=reach*.9){e=k;break;}if(q-k>=0&&at(q-k,p.y)>=reach*.9){e=-k;break;}}
      if(e==0)return;int o=clamp(q+2*e,0,size.x-1);q+=e;if(at(o,p.y)>=reach*.9)q=o;z=at(q,p.y);
    }
    slack=.15*z;
  }
  float x=float(p.x)+shift(z),f=fract(x);if(!near&&abs(x-float(q))>1.){x=float(q);f=0.;}
  ivec2 a=ivec2(int(floor(x)),p.y),b=a+ivec2(1,0);vec4 s=texelFetch(shapes,a,0),t=texelFetch(shapes,b,0);
  float i=abs(s.w-z)<slack?1.-f:0.,j=f>0.&&abs(t.w-z)<slack?f:0.;if(i+j<.5){if(near)return;a.x=q;s=texelFetch(shapes,a,0);i=1.;j=0.;}
  vec3 on=abs(texelFetch(touched,p,0).rgb-.5);bool plain=max(on.x,max(on.y,on.z))<.006&&(i==0.||open(a))&&(j==0.||open(b));
  color=plain?(i*texelFetch(inked,a,0)+j*texelFetch(inked,b,0))/(i+j)+vec4(0.,0.,0.,${FOUND}.):(i*texelFetch(before,a,0)+j*texelFetch(before,b,0))/(i+j);
  shape=vec4(i>=j?s.xyz:t.xyz,z);hint=texelFetch(hints,i>=j?a:b,0);
  gl_FragDepth=min(d,z>500.?1.:lens.y/(lens.y-lens.x)*(1.-lens.x/z))-2.4e-7;                    // four of the smallest steps that a depth can make
}`
const TAKEN = [/vec4 base=texture\(colors,xy\),s=texture\(shapes,xy\);float z=s\.w;/, `$&if(base.a>${FOUND - 1}.){o=vec4(base.rgb,base.a-${FOUND}.);return;}`]

export class TwoEyes extends binocular(Stage) {
  constructor(settings) {
    super(settings); this.U.numbers = this.waterU.numbers = uni(numbers()); this.U.small = uni(null)
    // lends: the right eye takes from the left one. For that it has a hidden picture of its own, `before` keeps the colors of the left one as they were before light and
    // glass were laid over them, and `touched` shows where these are in the right one. The depths of `touched` can be read while the picture itself is drawn.
    this.lends = true; this.reach = 40; this.close = new T.PerspectiveCamera(); const plain = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }
    this.before = new T.WebGLRenderTarget(1, 1, { ...plain, type: T.HalfFloatType }); this.touched = new T.WebGLRenderTarget(1, 1, { ...plain, depthBuffer: true, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) })
    this.taker = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthFunc: T.AlwaysDepth, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: TAKE,
      uniforms: { depths: uni(this.touched.depthTexture), touched: uni(this.touched.texture), before: uni(this.before.texture), inked: uni(null), after: uni(null), shapes: uni(null), hints: uni(null), across: uni(0), reach: uni(0), lens: uni(new T.Vector2()) } })
  }
  tailor(text) {
    if (NOISE.test(text)) text = text.replace(NOISE, `uniform sampler2D numbers;float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(numbers,(i+f+.5)/${TABLE}.,0.).r;}`)
    for (const [was, now] of TIES) text = text.replace(was, now)
    if (/uniform highp sampler2D colors,shapes,hints,bloom,shafts;/.test(text)) { if (!TAKEN[0].test(text)) throw new Error('the program of the pen has changed'); text = text.replace(...TAKEN) }
    if (CORNERS[0].test(text)) text = text.replace(...CORNERS).replace('uniform vec2 size,', 'uniform highp sampler2D small;uniform vec2 size,')
    return text
  }
  get shoreline() { return 112 }                              // so far, in meters, the water knows how deep it is
  dispose() {
    this.right?.main.dispose(); this.right?.print.dispose(); this.touched.depthTexture.dispose()
    for (const o of [this.before, this.touched, this.taker]) o.dispose(); super.dispose()
  }
  // The right eye draws into pictures of its own, so that the left ones are still there. The glow of the left one is used again.
  buffers(w, h) {
    const B = super.buffers(w, h); if (!this.lends || !this.eye || this.left?.of !== this.held_) return B
    const r = this.right; if (r?.w !== w || r.h !== h) { r?.main.dispose(); r?.print.dispose(); this.right = { w, h, main: hidden(w, h), print: B.print.clone() } }
    this.lent = true; return Object.create(B, { main: { value: this.right.main }, print: { value: this.right.print } })
  }
  sheer() { return [...this.copies.children, ...this.scene.children].filter(o => o.visible && (Array.isArray(o.material) || o.material?.transparent)) }
  // Draws only these things of the scene.
  only(some, camera) {
    if (!some.length) return
    const rest = [...this.copies.children, ...this.scene.children].filter(o => o.visible && o !== this.copies && !some.includes(o)); for (const o of rest) o.visible = false
    Stage.card.render(this.scene, camera); for (const o of rest) o.visible = true
  }
  colored(camera, material) {
    if (!this.lends || this.U.mirror.value) return super.colored(camera, material)
    const gl = Stage.card, { w, h, ipd, tall } = this.held_, main = gl.getRenderTarget(), sheer = this.sheer()
    if (!this.lent) {                                         // the left eye: solid things, a copy of the colors, then light and glass
      for (const o of sheer) o.visible = false; super.colored(camera, material); for (const o of sheer) o.visible = true
      this.before.setSize(w, h); this.copy(main, this.before, gl.getContext().COLOR_BUFFER_BIT); this.only(sheer, camera); this.left = { of: this.held_, main }; return
    }
    const { touched, taker, left, reach } = this, u = taker.uniforms, clear = gl.getClearColor(c1), alpha = gl.getClearAlpha(), [after, shapes, hints] = left.main.texture
    // The first round of distances goes into a picture of its own, since a depth cannot be read and written at once. The taker writes them into the real one.
    const away = this.land.children.filter(o => { if (!o.visible) return false; const { center, radius } = o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return -v1.copy(center).applyMatrix4(camera.matrixWorldInverse).z - radius > reach })
    for (const o of away) o.visible = false
    touched.setSize(w, h); gl.setRenderTarget(touched); gl.setClearColor(GRAY, 1); gl.clear(true, true, false); gl.setClearColor(clear, alpha)
    this.depths(camera, material, m => torn(m.geometry)); this.only(sheer, camera); gl.setRenderTarget(main)
    u.after.value = after; u.shapes.value = shapes; u.hints.value = hints; u.inked.value = left.print; u.across.value = ipd * h / tall / 2; u.reach.value = reach; u.lens.value.set(camera.near, camera.far)
    this.asker.material = taker; gl.render(this.asking, this.flat); this.heaven.renderOrder = 10; gl.render(this.scene, camera); for (const o of away) o.visible = true
  }
  // What the right eye still draws ends at `reach`.
  sift(camera, name) {
    [camera, name] = this.closer(camera, name); super.sift(camera, name)
  }
  closer(camera, name) {
    if (!this.lent || name !== 'eye') return [camera, name]
    const c = this.close; c.copy(camera, false); c.far = this.reach; c.updateProjectionMatrix(); return [c, 'gaps']
  }
  // Copies colors or depths from one hidden picture to another one of the same size. Afterwards the first one is the target again.
  copy(from, to, what) {
    const gl = Stage.card, c = gl.getContext(), fb = t => gl.properties.get(t).__webglFramebuffer; gl.setRenderTarget(to); gl.setRenderTarget(from)
    c.bindFramebuffer(c.READ_FRAMEBUFFER, fb(from)); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, fb(to)); c.readBuffer(c.COLOR_ATTACHMENT0)
    c.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, what, c.NEAREST); c.bindFramebuffer(c.FRAMEBUFFER, fb(from))
  }
  darkens() { return false }                                  // the shadows are a job of their own: sun()
  sun() { this.castShadow() }

  /**
   * Which living things keep still in this step? Moving an animal means placing each of its several hundred parts anew. One that is near and in view moves in
   * every step, one that is far away in every second to fourth, and one behind the wearer in every sixth. They take turns, so that no step is much longer than the others.
   */
  tick(t, dt, pointer) { this.steps = (this.steps ?? 0) + 1; super.tick(t, dt, pointer) }
  rests(node) {
    if (!this.held_) return false
    let top = node.top_
    if (!top) { top = node; while (top.up?.up) top = top.up; node.top_ = top; top.lot_ ??= this.lots = (this.lots ?? 0) + 1 }
    if (top.asked_ === this.steps) return top.rests_
    const { position: p, quaternion } = this.held_, m = top.matrix, at = top.self?.at, x = (at?.x ?? m[12]) - p.x, z = (at?.z ?? m[14]) - p.z, far = Math.hypot(x, z), ahead = v1.set(0, 0, -1).applyQuaternion(quaternion)
    const seen = far < 9 || (x * ahead.x + z * ahead.z) > .5 * far * Math.hypot(ahead.x, ahead.z), every = !seen ? 6 : far < 14 ? 1 : far < 26 ? 2 : 4
    top.asked_ = this.steps; return top.rests_ = (this.steps + top.lot_) % every !== 0
  }

}
