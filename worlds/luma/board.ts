// A sheet with writing on it that stands in the world, at its true distance. Both eyes see it where it is, so nothing contradicts its depth.
import * as T from 'three'
import {rotate, type Quat, type Vec} from '../../reverie/luma/pilot.ts'
import {FINE, px} from './text.ts'
export {lines, px} from './text.ts'

// The signs of a world look like the world. Ninety-Nine is ink on paper: black letters on a white strip with straight corners, and nothing blue.
const PRINTED = new URLSearchParams(globalThis.location?.search ?? '').get('product') === 'ninety-nine'
export const [INK, QUIET, WARM, BACK, EDGE] = PRINTED ? ['#0b0a0a', '#555555', '#d8231a', '#ffffff', '#0b0a0a'] : ['#eaf3ff', '#9db2cc', '#ffc56b', '#0b1626', '#35527a']
export const letters = (size:number, weight = 500) => `${weight} ${Math.round(size * FINE)}px "Noto Sans", system-ui, sans-serif`

export class Board {
  mesh:T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>
  private paper = document.createElement('canvas')
  private drawn = ''
  readonly wide:number
  readonly tall:number
  constructor(wide:number, tall:number) {
    this.wide = wide; this.tall = tall
    this.paper.width = wide * FINE; this.paper.height = tall * FINE
    // The library's renderer writes colors as they are, without a conversion. So a color that is meant as seen must not be converted either.
    const map = new T.CanvasTexture(this.paper); map.colorSpace = T.NoColorSpace; map.anisotropy = 4
    this.mesh = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.MeshBasicMaterial({map, transparent: true, depthTest: false, toneMapped: false}))
    this.mesh.visible = false
  }
  /** Draws only if `what` differs from the last time. The painter measures in meters from the upper left corner. */
  draw(what:string, paint:(c:CanvasRenderingContext2D) => void) {
    if (what === this.drawn) return
    this.drawn = what
    const c = this.paper.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.paper.width, this.paper.height)
    paint(c); this.mesh.material.map!.needsUpdate = true
  }
  /** Stands it `far` meters in front of the eye, in the direction `turn` on the ground, `low` radians below the horizon, facing the wearer. */
  stand(eye:Vec, turn:number, far:number, low = 0) {
    const {mesh} = this
    mesh.position.set(eye[0] - Math.sin(turn) * Math.cos(low) * far, eye[1] - Math.sin(low) * far, eye[2] - Math.cos(turn) * Math.cos(low) * far)
    mesh.rotation.set(-low, turn, 0, 'YXZ'); mesh.updateMatrixWorld()
  }
  /** Holds it flat before a window's picture: `right` and `up` meters from the middle, at `far` meters. In the glasses nothing may stick to the display like that. */
  face(eye:Vec, q:Quat, right:number, up:number, far:number) {
    const {mesh} = this, [x, y, z] = rotate(q, [right, up, -far])
    mesh.position.set(eye[0] + x, eye[1] + y, eye[2] + z); mesh.quaternion.set(...q); mesh.updateMatrixWorld()
  }
  /** Where a gaze meets the sheet, in meters from the upper left corner, or null. */
  hit(eye:Vec, q:Quat):[number, number] | null {
    const ray = new T.Ray(new T.Vector3(...eye), new T.Vector3(...rotate(q, [0, 0, -1]))).applyMatrix4(this.mesh.matrixWorld.clone().invert())
    if (Math.abs(ray.direction.z) < 1e-6) return null
    const t = -ray.origin.z / ray.direction.z, x = ray.origin.x + t * ray.direction.x + this.wide / 2, y = this.tall / 2 - ray.origin.y - t * ray.direction.y
    return t > 0 && x >= 0 && x <= this.wide && y >= 0 && y <= this.tall ? [x, y] : null
  }
}
export function panel(c:CanvasRenderingContext2D, x:number, y:number, w:number, h:number, fill:string, edge?:string) {
  c.beginPath(); c.roundRect(px(x), px(y), px(w), px(h), PRINTED ? 0 : px(.02)); c.fillStyle = fill; c.fill()
  if (edge) { c.strokeStyle = edge; c.lineWidth = px(.003); c.stroke() }
}
