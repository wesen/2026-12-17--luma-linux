// The library's stage, drawn for two eyes. A pair of pictures takes several refreshes of the display. A finished pair is shown again at every
// refresh, as it looks from where the head is by then, so the world stands still while the head turns and the wearer walks.
import * as T from '../vendor/three.module.min.js'
import { Stage, hidden, torn } from '../lib/stage.js'

const DIAGONAL = 52 * Math.PI / 180                           // of one eye's picture in the glasses
const PLANE = 4                                               // at this distance, in meters, both eyes see a thing at the same place of the display
const MARGIN = 1.12                                           // drawn a little wider than shown, so that a turn finds something at the edge
const sheet = (w, h) => new T.WebGLRenderTarget(w, h, { type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false })

/**
 * What the display shows to one eye. view: { width, height } of one eye in pixels, ipd in meters, and the wearer's shift x and y in pixels.
 * diagonal: how much of the world it shows from corner to corner, in radians, if it is not one of the glasses.
 * The two halves are not symmetric: they are moved so that things four meters away fall together.
 */
export function lens(out, i, { width, height, ipd, x = 0, y = 0, diagonal = DIAGONAL }, near = .08, far = 460) {
  const aspect = width / height, tall = Math.tan(diagonal / 2) / Math.hypot(aspect, 1), wide = tall * aspect, side = i ? 1 : -1
  out.makePerspective(-wide * near, wide * near, tall * near, -tall * near, near, far)
  out.elements[8] = -side * ipd / 2 / PLANE / wide + side * 2 * x / width; out.elements[9] = side * 2 * y / height
  return out
}
// The grid that carries a finished picture: so many cells from side to side and from top to bottom, on every refresh for both eyes.
const ACROSS = 160, DOWN = 100
const grid = (() => {
  const g = new T.BufferGeometry(), at = [], of = [], n = ACROSS + 3          // one more row on every side, far outside: there the edge of the picture goes on
  for (let y = -1; y <= DOWN + 1; y++) for (let x = -1; x <= ACROSS + 1; x++) at.push(x < 0 ? -.6 : x > ACROSS ? 1.6 : x / ACROSS, y < 0 ? -.6 : y > DOWN ? 1.6 : y / DOWN, 0)
  for (let y = 0; y < DOWN + 2; y++) for (let x = 0; x < ACROSS + 2; x++) { const a = y * n + x; of.push(a, a + 1, a + n, a + 1, a + n + 1, a + n) }
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(of); return g
})()
const v1 = new T.Vector3(), v2 = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), q1 = new T.Quaternion(), c1 = new T.Color(), GRAY = new T.Color(.5, .5, .5)
/**
 * How to see a finished picture from another place. A pixel of it is a direction d in the space of the eye that it was drawn for, and what one sees there is
 * d / near away from that eye, with near = 1 / distance. Seen from the eye of now it is at turn * d + near * move. Both are linear in the place on the
 * picture as long as near is, and near is linear on everything flat. So a triangle of the grid that lies on a plane is carried to exactly the right place.
 */
export function carry(turn, move, then, now) {
  const back = q1.copy(now.quaternion).invert(); move.copy(then.position).sub(now.position).applyQuaternion(back)
  return turn.setFromMatrix4(m1.makeRotationFromQuaternion(back.multiply(then.quaternion)))
}
const eyeOf = (out, { position, quaternion }, i, ipd) => { out.quaternion.copy(quaternion); out.position.set((i ? 1 : -1) * ipd / 2, 0, 0).applyQuaternion(quaternion).add(position); return out }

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

const uni = value => ({ value }), corners = () => new T.WebGLRenderTarget(ACROSS + 1, DOWN + 1, { format: T.RedFormat, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false })

export class TwoEyes extends Stage {
  constructor(settings) {
    super(settings); this.U.numbers = this.waterU.numbers = uni(numbers()); this.U.small = uni(null)
    // lends: the right eye takes from the left one. For that it has a hidden picture of its own, `before` keeps the colors of the left one as they were before light and
    // glass were laid over them, and `touched` shows where these are in the right one. The depths of `touched` can be read while the picture itself is drawn.
    this.lends = true; this.reach = 40; this.close = new T.PerspectiveCamera(); const plain = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }
    this.before = new T.WebGLRenderTarget(1, 1, { ...plain, type: T.HalfFloatType }); this.touched = new T.WebGLRenderTarget(1, 1, { ...plain, depthBuffer: true, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) })
    this.taker = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthFunc: T.AlwaysDepth, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: TAKE,
      uniforms: { depths: uni(this.touched.depthTexture), touched: uni(this.touched.texture), before: uni(this.before.texture), inked: uni(null), after: uni(null), shapes: uni(null), hints: uni(null), across: uni(0), reach: uni(0), lens: uni(new T.Vector2()) } })
    const spot = () => ({ position: new T.Vector3(), quaternion: new T.Quaternion() })
    // A pair: for each eye the picture, how near things are at each corner of the grid, the lens it was drawn with, and where that eye was.
    this.pairs = [0, 1].map(() => ({ ready: false, turn: 0, sides: [0, 1].map(() => ({ page: sheet(1, 1), near: corners(), lens: new T.Matrix4(), eye: spot() })) })); this.now = spot()
    this.moves = true                                         // false: a finished picture is only turned with the head, and does not follow its movement
    this.both = new T.PerspectiveCamera(); this.eye = 0; this.tiny = .011          // a radius in radians: 1.3 degrees across, or about 50 dots of the display. One can see that, so it is a price and not free
    this.warp = new T.ShaderMaterial({
      glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { page: uni(null), near: uni(null), turn: uni(new T.Matrix3()), move: uni(new T.Vector3()), drawn: uni(new T.Vector4()), lens: uni(new T.Vector4()), rim: uni(new T.Vector2()), dim: uni(1) },
      vertexShader: `out vec2 xy;uniform highp sampler2D near;uniform mat3 turn;uniform vec3 move;uniform vec4 drawn,lens;
void main(){
  xy=position.xy;float n=texelFetch(near,ivec2(round(clamp(xy,0.,1.)*vec2(${ACROSS}.,${DOWN}.))),0).r;      // 1 / distance
  vec3 p=turn*vec3((xy*2.-1.+drawn.zw)/drawn.xy,-1.)+n*move;
  gl_Position=vec4(p.xy*lens.xy+p.z*lens.zw,-p.z-.16*n,-p.z);                                                // the third number only decides what is in front: 8 cm away is the nearest, and the sky is the farthest
}`,
      fragmentShader: 'in vec2 xy;out vec4 o;uniform sampler2D page;uniform vec2 rim;uniform float dim;void main(){o=vec4(texture(page,clamp(xy,rim,1.-rim)).rgb*dim,1.);}',
    })
    const carrier = new T.Mesh(grid, this.warp); carrier.frustumCulled = false
    this.sheets = new T.Scene(); this.sheets.add(carrier); this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    // How near is what one sees at a corner of the grid? Where something stands in front of something else, everything around its edge counts as the nearer
    // one: then the edge keeps its form, and what is behind it is stretched. On a plane, near changes evenly, and the corner itself is asked.
    this.nearest = new T.ShaderMaterial({
      glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { shapes: uni(null), size: uni(new T.Vector2()) }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;out vec4 o;uniform highp sampler2D shapes;uniform vec2 size;
void main(){
  // shapes is the small picture of distances. 49 questions to the large one take almost a millisecond, since its 16 bytes for each pixel do not fit into the fast memory of the chip.
  vec2 cell=size/2./vec2(${ACROSS}.,${DOWN}.),at=(gl_FragCoord.xy-.5)*cell+.25;float here=0.,most=0.;ivec2 last=textureSize(shapes,0)-1;
  for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){float z=texelFetch(shapes,clamp(ivec2(floor(at+vec2(x,y)*cell/3.)),ivec2(0),last),0).r,n=z>500.?0.:1./max(z,.08);most=max(most,n);if(x==0&&y==0)here=n;}
  o=vec4(most-here>.02+.12*here?most:here,0.,0.,1.);
}`,
    })
    this.half = new T.WebGLRenderTarget(1, 1, { format: T.RedFormat, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false })
    this.halve = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: this.nearest.uniforms, vertexShader: this.nearest.vertexShader, fragmentShader: 'precision highp float;out vec4 o;uniform highp sampler2D shapes;void main(){o=vec4(texelFetch(shapes,ivec2(gl_FragCoord.xy)*2,0).w);}' })
    this.asking = new T.Scene(); const page = new T.Mesh(new T.PlaneGeometry(2, 2), this.nearest); page.frustumCulled = false; this.asking.add(this.asker = page)
    /** Things that are shown over the world at every refresh, such as a menu: drawn with the newest pose, at their true place in the world. */
    this.front = new T.Scene(); this.seer = new T.PerspectiveCamera(); this.seer.matrixAutoUpdate = this.seer.matrixWorldAutoUpdate = false
  }
  tailor(text) {
    if (NOISE.test(text)) text = text.replace(NOISE, `uniform sampler2D numbers;float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(numbers,(i+f+.5)/${TABLE}.,0.).r;}`)
    for (const [was, now] of TIES) text = text.replace(was, now)
    if (/uniform highp sampler2D colors,shapes,hints,bloom,shafts;/.test(text)) { if (!TAKEN[0].test(text)) throw new Error('the program of the pen has changed'); text = text.replace(...TAKEN) }
    if (CORNERS[0].test(text)) text = text.replace(...CORNERS).replace('uniform vec2 size,', 'uniform highp sampler2D small;uniform vec2 size,')
    return text
  }
  get ready() { return this.pairs[0].ready }
  get turn() { return this.pairs[0].turn }
  get shoreline() { return 112 }                              // so far, in meters, the water knows how deep it is

  /**
   * Fixes the moment that both eyes will see. head: { position, quaternion }, scale: 1 is one drawn pixel for each of the display. turn: in which direction the body
   * stands. The body turns in large steps, and no picture can be carried that far. So whoever shows the pair asks for `turn`, and shows it as if the body still stood like that.
   */
  hold(head, view, scale, turn = 0) {
    const { width, height } = view, o = lens(m1, 0, view).elements, more = [MARGIN + Math.abs(o[8]), MARGIN + Math.abs(o[9])]
    // Each eye is an ordinary camera, as the library expects it: symmetric, and wide enough for the shifted half of the display. The shift comes with present().
    const w = Math.round(width * scale * more[0]), h = Math.round(height * scale * more[1]), tall = more[1] / o[5]
    this.held_ = { position: head.position.clone(), quaternion: head.quaternion.clone(), ipd: view.ipd, w, h, tall, turn }
    const ahead = new T.Vector3(0, 0, -1).applyQuaternion(head.quaternion).setY(0), p = head.position
    if (ahead.lengthSq() < 1e-4) ahead.set(0, 0, -1)
    ahead.normalize().multiplyScalar(6)
    this.eyes = { from: p.toArray(), look: [p.x + ahead.x, p.y - .8, p.z + ahead.z], exact: true }          // around this place are the shadows and the motes
    // One camera for what either eye sees: a little behind the head, between the eyes.
    const c = this.both; this.look(c, new T.Vector3(0, 0, view.ipd / 2 / (tall * w / h)))
  }
  look(c, offset) {
    const { position, quaternion, w, h, tall } = this.held_
    c.fov = 2 * Math.atan(tall) * 180 / Math.PI; c.aspect = w / h; c.near = .08; c.far = this.camera.far
    c.position.copy(offset).applyQuaternion(quaternion).add(position); c.quaternion.copy(quaternion); c.updateMatrixWorld(); c.updateProjectionMatrix()
  }
  /** The camera of one eye. The library calls this for every picture. */
  aim() {
    const c = this.camera; this.look(c, new T.Vector3((this.eye ? 1 : -1) * this.held_.ipd / 2, 0, 0))
    this.U.eye.value.copy(c.position); this.water.position.x = this.held_.position.x; this.water.position.z = this.held_.position.z
  }
  /** Gives back what a stage for two eyes has besides an ordinary one. What stands in front belongs to the page, which shows it in the next land as well. */
  dispose() {
    for (const { sides } of this.pairs) for (const { page, near } of sides) { page.dispose(); near.dispose() }          // the grid and the table of numbers belong to all stages
    this.right?.main.dispose(); this.right?.print.dispose(); this.touched.depthTexture.dispose()
    for (const o of [this.before, this.touched, this.taker, this.half, this.warp, this.nearest, this.halve, this.asker.geometry]) o.dispose(); super.dispose()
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

  /** Draws and prints one eye. Eye 0 comes first. With `single`, for a window, there is no other one. */
  world(i) {
    const next = this.pairs[1], side = next.sides[i], { w, h, quaternion } = this.held_
    this.eye = i; this.metered = i === 1; side.page.setSize(w, h); this.paper = side.page
    this.draw(null, w, h); if (!i && this.left) this.left.print = this.drawn.B.print.texture
    this.nearest.uniforms.size.value.set(w, h); this.ask(this.nearest, side.near, this.half.texture)
    side.lens.copy(this.camera.projectionMatrix); side.eye.position.copy(this.camera.position); side.eye.quaternion.copy(quaternion)
    if (i || this.single) { next.ready = true; next.turn = this.held_.turn; this.pairs.reverse() }
  }
  ask(material, target, shapes = this.drawn.B.main.texture[1]) { const gl = Stage.card; this.nearest.uniforms.shapes.value = shapes; this.asker.material = material; gl.setRenderTarget(target); gl.render(this.asking, this.flat) }
  outline(press) { const { w, h } = this.drawn; this.half.setSize(w >> 1, h >> 1); this.ask(this.halve, this.half); this.U.small.value = this.half.texture; super.outline(press) }
  forget() { for (const p of this.pairs) p.ready = false }

  /** A photo: one picture from one point, in any print. wide: how many radians of the world it shows from left to right. Gives a canvas. This takes as long as several refreshes. */
  photo({ position, quaternion }, wide, w, h, style) {
    this.left = null; const was = { held_: this.held_, eyes: this.eyes, paper: this.paper, metered: this.metered, eye: this.eye, tiny: this.tiny, lends: this.lends }, print = this.settings.style, page = sheet(w, h), rows = new Uint8Array(4 * w * h)
    this.held_ = { position: position.clone(), quaternion: quaternion.clone(), ipd: 0, w, h, tall: Math.tan(wide / 2) * h / w }; this.look(this.both, v1.set(0, 0, 0)); this.tiny = .004 * wide
    this.paper = page; this.metered = this.lends = false; this.eye = 0; this.settings.style = style
    this.draw(null, w, h); Stage.card.readRenderTargetPixels(page, 0, 0, w, h, rows); page.dispose()
    Object.assign(this, was); this.settings.style = print
    const out = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = out.getContext('2d'), picture = c.createImageData(w, h)
    for (let y = 0; y < h; y++) picture.data.set(rows.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y)
    for (let i = 3; i < picture.data.length; i += 4) picture.data[i] = 255
    c.putImageData(picture, 0, 0); return out
  }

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

  /** Shows the last finished pair as it looks from where the head is now. both: false for a single picture in a window. dim: how bright, from 0 to 1. Before the first pair is ready, only the things in front are shown. */
  present(head, view, both = true, dim = 1) {
    const gl = Stage.card, { width: w, height: h } = view, n = both ? 2 : 1, [shown] = this.pairs, u = this.warp.uniforms
    if (gl.domElement.width !== w * n || gl.domElement.height !== h) gl.setSize(w * n, h, false)
    gl.setRenderTarget(null)
    gl.clear(true, true, false); u.dim.value = dim
    gl.setScissorTest(true)
    for (let i = 0; i < n; i++) {
      const { page, near, lens: { elements: o }, eye } = shown.sides[i], c = this.seer, { elements: p } = m2
      lens(m2, i, view); gl.setScissor(i * w, 0, w, h); gl.setViewport(i * w, 0, w, h)
      if (shown.ready) {
        carry(u.turn.value, u.move.value, eye, eyeOf(this.now, head, i, view.ipd)); if (!this.moves) u.move.value.set(0, 0, 0)
        u.drawn.value.set(o[0], o[5], o[8], o[9]); u.lens.value.set(p[0], p[5], p[8], p[9]); u.page.value = page.texture; u.near.value = near.texture; u.rim.value.set(.5 / page.width, .5 / page.height); gl.render(this.sheets, this.flat)
      }
      if (!this.front.children.some(o => o.visible)) continue
      c.projectionMatrix.copy(m2); c.projectionMatrixInverse.copy(m2).invert()
      c.position.set((i ? 1 : -1) * view.ipd / 2, 0, 0).applyQuaternion(head.quaternion).add(head.position); c.matrix.compose(c.position, head.quaternion, c.scale.set(1, 1, 1)); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert()
      gl.clear(false, true, false); gl.render(this.front, c)
    }
    gl.setScissorTest(false); gl.setViewport(0, 0, w * n, h)
  }
}
