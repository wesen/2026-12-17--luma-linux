// What does the picture show? The stage keeps hidden pictures of every scene, and one of them holds two numbers for every pixel: who is drawn there, and how far away it is.
// Here a very small copy of it is read back from the graphics card, some times in a second, and the numbers are turned into copies again. So whoever asks knows what one really sees:
// nothing that stands behind a hill, and everything that looks through a gap. The answer comes a few pictures later, so that nobody has to wait for the card.
import * as T from '../vendor/three.module.min.js'
import { Stage, screenPass, pass } from './stage.js'

export const WIDE = 64, HIGH = 40, SKY = 900          // so many cells, and from which distance on there is only the sky
export const LAND = .021, WATER = .013                // the numbers of the land and of the water. Every other copy has one of its own (dress in stage.js)
const near = (a, b) => Math.abs(a - b) < 1e-4
const SMALL = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D shapes;uniform vec4 part;
void main(){vec4 s=texture(shapes,part.xy+xy*part.zw);o=vec4(abs(s.z),s.w,0.,1.);}`          // whoever is somebody has a number below zero in the look of ninetynine.js

// #region glance
export class Glance {
  // wide and high: how many cells the small picture has. canvas: only pictures that were drawn for it are read, and none of those that somebody takes in between, in another size.
  constructor(wide = WIDE, high = HIGH, canvas = null) { Object.assign(this, { wide, high, canvas, seen: null, asked: null }) }
  // Ask for the picture that was drawn last. part: the piece of it that is wanted, from the left, from the bottom, and how much of it. A second question waits until the first one is answered.
  ask(stage, part = [0, 0, 1, 1]) {
    const { drawn } = stage ?? {}, { canvas } = this; if (this.asked || !drawn || canvas && (drawn.w !== canvas.width || drawn.h !== canvas.height)) return false
    const card = Stage.card, gl = card.getContext(), { wide, high } = this, size = wide * high * 16
    this.target ??= new T.WebGLRenderTarget(wide, high, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }); this.program ??= screenPass(SMALL, { shapes: { value: null }, part: { value: new T.Vector4() } }); this.box ??= gl.createBuffer()
    pass(this.program, this.target, { shapes: stage.drawn.B.main.texture[1], part })
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.box); gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ); gl.readPixels(0, 0, wide, high, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); card.setRenderTarget(null)
    const { camera } = stage; this.asked = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), stage, part, view: { from: camera.position.toArray(), m: camera.matrixWorldInverse.elements.slice(), p: camera.projectionMatrix.elements.slice() } }; gl.flush(); return true
  }
  // Is the answer there? Then it is written into seen: who, far and the camera of that picture. Rows run from the top to the bottom.
  get answer() {
    if (!this.asked) return null
    const gl = Stage.card.getContext(), { fence, stage, part, view } = this.asked, state = gl.clientWaitSync(fence, 0, 0); if (state === gl.TIMEOUT_EXPIRED) return null
    gl.deleteSync(fence); this.asked = null; if (state === gl.WAIT_FAILED) return null
    const { wide, high } = this, raw = this.raw ??= new Float32Array(wide * high * 4), who = new Float32Array(wide * high), far = new Float32Array(wide * high); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.box); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, raw); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const q = 4 * ((high - 1 - j) * wide + i), k = j * wide + i; who[k] = raw[q]; far[k] = raw[q + 1] }
    return this.seen = { who, far, wide, high, stage, part, view, at: performance.now() }
  }
  dispose() { this.target?.dispose(); this.program?.dispose(); if (this.box) Stage.card.getContext().deleteBuffer(this.box); if (this.asked) Stage.card.getContext().deleteSync(this.asked.fence); this.asked = null }
}
// #endregion

// Which copies have these numbers? A map from the number to the copy. For things that have grown, the stage may know it itself (whose).
export function owners(stage, numbers) {
  const wanted = new Set([...numbers].filter(n => n > 0 && !near(n, LAND) && !near(n, WATER))), found = new Map(); if (!wanted.size) return found
  for (const mesh of stage.meshes.values()) { const { array } = (mesh.whole ?? mesh.geometry).attributes.iData, { nodes } = mesh; for (let i = 0; i < nodes.length; i++) if (wanted.has(array[4 * i])) found.set(array[4 * i], nodes[i]) }
  if (stage.whose) for (const n of wanted) if (!found.has(n)) { const it = stage.whose(n); if (it) found.set(n, it.node ?? grownThing(stage, it)) }
  return found
}
// #region grownThing
// What has grown is a row in a table, and no copy. Here such a row becomes something that can be asked like a copy: what it is called, where it stands, how large it is. The same row always gives the same object.
const rows = new WeakMap()
export function grownThing(stage, { layer, form, row }) {
  let known = rows.get(layer); if (!known) rows.set(layer, known = new Map()); if (known.has(row)) return known.get(row)
  const R = layer.rows, q = 10 * row, k = R[q + 6], made = stage.planted?.thicket.beds.find(b => b.layer === layer)?.made[form], look = layer.looks?.[form] ?? {}, high = k * (made?.high ?? look.top ?? 1), low = k * (made?.low ?? 0), wide = Math.max(.05, k * (made?.wide ?? look.crown ?? .5))
  const thing = { grown: true, name: layer.name, kind: layer.forms[form]?.name ?? layer.name, layer, form, row, region: layer.of ?? null, high, low, wide, up: null, path: `/${layer.of ?? 'world'}/${layer.name}#${row}`, matrix: [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, R[q], R[q + 1], R[q + 2], 1] }
  if (made) known.set(row, thing); return thing
}
// #endregion
export const isLand = n => near(n, LAND), isWater = n => near(n, WATER)
// The cell of a glance in which a point of the picture lies, given from 0 to 1 across and down. -1: outside.
export const cellAt = ({ wide, high }, u, v) => u < 0 || v < 0 || u >= 1 || v >= 1 ? -1 : Math.floor(v * high) * wide + Math.floor(u * wide)
// Is there a free line of sight to a point that lies so far away and appears here? Something stands in front of it if the picture is clearly nearer there. slack: how much nearer, in meters.
export function hides(seen, u, v, far, slack = 1) { const k = cellAt(seen, u, v); return k < 0 ? null : seen.far[k] < far - slack - .03 * far ? seen.who[k] : null }
