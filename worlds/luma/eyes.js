// The library's stage, drawn for two eyes. A pair of pictures takes several refreshes of the display. A finished pair is shown again at every
// refresh, turned to where the head points by then, so the world stands still while the head moves.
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
const v1 = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), q1 = new T.Quaternion(), A = new T.Matrix3(), B = new T.Matrix3()
/** Takes a point on the display (0 to 1) to the same direction in a picture that was drawn with `drawn` while the head was turned by `then`. */
export function turned(out, display, drawn, then, now) {
  const p = display.elements, o = drawn.elements, d = m1.makeRotationFromQuaternion(q1.copy(then).invert().multiply(now)).elements
  A.set(2 / p[0], 0, (p[8] - 1) / p[0], 0, 2 / p[5], (p[9] - 1) / p[5], 0, 0, -1)
  B.set(o[0] / 2, 0, (o[8] - 1) / 2, 0, o[5] / 2, (o[9] - 1) / 2, 0, 0, -1)
  return out.set(d[0], d[4], d[8], d[1], d[5], d[9], d[2], d[6], d[10]).premultiply(B).multiply(A)
}

export class TwoEyes extends Stage {
  constructor(settings) {
    super(settings)
    this.pairs = [0, 1].map(() => ({ turn: new T.Quaternion(), ready: false, sides: [0, 1].map(() => ({ page: sheet(1, 1), lens: new T.Matrix4() })) }))
    this.both = new T.PerspectiveCamera(); this.eye = 0; this.tiny = .011          // a radius in radians: 1.3 degrees across, or about 50 dots of the display. One can see that, so it is a price and not free
    this.warp = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { page: { value: null }, turned: { value: new T.Matrix3() }, rim: { value: new T.Vector2() }, dim: { value: 1 } },
      vertexShader: 'varying vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 xy;uniform sampler2D page;uniform highp mat3 turned;uniform vec2 rim;uniform float dim;void main(){vec3 at=turned*vec3(xy,1.);gl_FragColor=vec4(texture2D(page,clamp(at.xy/at.z,rim,1.-rim)).rgb*dim,1.);}',
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.warp); quad.frustumCulled = false
    this.sheets = new T.Scene(); this.sheets.add(quad); this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    /** Things that are shown over the world at every refresh, such as a menu: drawn with the newest pose, at their true place in the world. */
    this.front = new T.Scene(); this.seer = new T.PerspectiveCamera(); this.seer.matrixAutoUpdate = this.seer.matrixWorldAutoUpdate = false
  }
  get ready() { return this.pairs[0].ready }
  get shoreline() { return 112 }                              // so far, in meters, the water knows how deep it is

  /** Fixes the moment that both eyes will see. head: { position, quaternion }, scale: 1 is one drawn pixel for each of the display. */
  hold(head, view, scale) {
    const { width, height } = view, o = lens(m1, 0, view).elements, more = [MARGIN + Math.abs(o[8]), MARGIN + Math.abs(o[9])]
    // Each eye is an ordinary camera, as the library expects it: symmetric, and wide enough for the shifted half of the display. The shift comes with present().
    const w = Math.round(width * scale * more[0]), h = Math.round(height * scale * more[1]), tall = more[1] / o[5]
    this.held_ = { position: head.position.clone(), quaternion: head.quaternion.clone(), ipd: view.ipd, w, h, tall }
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
    for (const { sides } of this.pairs) for (const { page } of sides) page.dispose()
    this.sheets.traverse(m => m.geometry?.dispose()); this.warp.dispose(); super.dispose()
  }
  darkens() { return false }                                  // the shadows are a job of their own: sun()
  sun() { this.castShadow() }

  /** Draws and prints one eye. Eye 0 comes first. */
  world(i) {
    const next = this.pairs[1], side = next.sides[i], { w, h, quaternion } = this.held_
    this.eye = i; this.metered = i === 1; side.page.setSize(w, h); this.paper = side.page
    this.draw(null, w, h)
    side.lens.copy(this.camera.projectionMatrix)
    if (i === 0) next.turn.copy(quaternion); else { next.ready = true; this.pairs.reverse() }
  }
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

  /** Shows the last finished pair, turned to where the head points now. both: false for a single picture in a window. dim: how bright, from 0 to 1. Before the first pair is ready, only the things in front are shown. */
  present(head, view, both = true, dim = 1) {
    const gl = Stage.card, { width: w, height: h } = view, n = both ? 2 : 1, [shown] = this.pairs, u = this.warp.uniforms
    if (gl.domElement.width !== w * n || gl.domElement.height !== h) gl.setSize(w * n, h, false)
    gl.setRenderTarget(null)
    gl.clear(true, true, false); u.dim.value = dim
    gl.setScissorTest(true)
    for (let i = 0; i < n; i++) {
      const { page, lens: drawn } = shown.sides[i], c = this.seer
      lens(m2, i, view); gl.setScissor(i * w, 0, w, h); gl.setViewport(i * w, 0, w, h)
      if (shown.ready) { turned(u.turned.value, m2, drawn, shown.turn, head.quaternion); u.page.value = page.texture; u.rim.value.set(.5 / page.width, .5 / page.height); gl.render(this.sheets, this.flat) }
      if (!this.front.children.some(o => o.visible)) continue
      c.projectionMatrix.copy(m2); c.projectionMatrixInverse.copy(m2).invert()
      c.position.set((i ? 1 : -1) * view.ipd / 2, 0, 0).applyQuaternion(head.quaternion).add(head.position); c.matrix.compose(c.position, head.quaternion, c.scale.set(1, 1, 1)); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert()
      gl.clear(false, true, false); gl.render(this.front, c)
    }
    gl.setScissorTest(false); gl.setViewport(0, 0, w * n, h)
  }
}
