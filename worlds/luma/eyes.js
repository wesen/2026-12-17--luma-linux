// The library's stage, drawn for two eyes. A pair of pictures takes several refreshes of the display. A finished pair is shown again at every
// refresh, as it looks from where the head is by then, so the world stands still while the head turns and the wearer walks.
import * as T from '../vendor/three.module.min.js'
import { Stage } from '../lib/stage.js'

const DIAGONAL = 52 * Math.PI / 180                           // of one eye's picture in the glasses
const PLANE = 4                                               // at this distance, in meters, both eyes see a thing at the same place of the display
const MARGIN = 1.12                                           // drawn a little wider than shown, so that a turn finds something at the edge
const sheet = (w, h) => new T.WebGLRenderTarget(w, h, { type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false })

/**
 * What the display shows to one eye. view: { width, height } of one eye in pixels, ipd in meters, and the wearer's shift x and y in pixels.
 * The two halves are not symmetric: they are moved so that things four meters away fall together.
 */
export function lens(out, i, { width, height, ipd, x = 0, y = 0 }, near = .08, far = 460) {
  const aspect = width / height, tall = Math.tan(DIAGONAL / 2) / Math.hypot(aspect, 1), wide = tall * aspect, side = i ? 1 : -1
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
const v1 = new T.Vector3(), v2 = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), q1 = new T.Quaternion()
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

const uni = value => ({ value }), corners = () => new T.WebGLRenderTarget(ACROSS + 1, DOWN + 1, { format: T.RedFormat, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false })

export class TwoEyes extends Stage {
  constructor(settings) {
    super(settings); this.U.numbers = this.waterU.numbers = uni(numbers()); this.U.small = uni(null)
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
    for (const o of [this.half, this.warp, this.nearest, this.halve, this.asker.geometry]) o.dispose(); super.dispose()
  }
  darkens() { return false }                                  // the shadows are a job of their own: sun()
  sun() { this.castShadow() }

  /** Draws and prints one eye. Eye 0 comes first. */
  world(i) {
    const next = this.pairs[1], side = next.sides[i], { w, h, quaternion } = this.held_
    this.eye = i; this.metered = i === 1; side.page.setSize(w, h); this.paper = side.page
    this.draw(null, w, h)
    this.nearest.uniforms.size.value.set(w, h); this.ask(this.nearest, side.near, this.half.texture)
    side.lens.copy(this.camera.projectionMatrix); side.eye.position.copy(this.camera.position); side.eye.quaternion.copy(quaternion)
    if (i) { next.ready = true; next.turn = this.held_.turn; this.pairs.reverse() }
  }
  ask(material, target, shapes = this.drawn.B.main.texture[1]) { const gl = Stage.card; this.nearest.uniforms.shapes.value = shapes; this.asker.material = material; gl.setRenderTarget(target); gl.render(this.asking, this.flat) }
  outline(press) { const { w, h } = this.drawn; this.half.setSize(w >> 1, h >> 1); this.ask(this.halve, this.half); this.U.small.value = this.half.texture; super.outline(press) }
  forget() { for (const p of this.pairs) p.ready = false }

  /** A photo: one picture from one point, in any print. wide: how many radians of the world it shows from left to right. Gives a canvas. This takes as long as several refreshes. */
  photo({ position, quaternion }, wide, w, h, style) {
    const was = { held_: this.held_, eyes: this.eyes, paper: this.paper, metered: this.metered, eye: this.eye, tiny: this.tiny }, print = this.settings.style, page = sheet(w, h), rows = new Uint8Array(4 * w * h)
    this.held_ = { position: position.clone(), quaternion: quaternion.clone(), ipd: 0, w, h, tall: Math.tan(wide / 2) * h / w }; this.look(this.both, v1.set(0, 0, 0)); this.tiny = .004 * wide
    this.paper = page; this.metered = false; this.eye = 0; this.settings.style = style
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
