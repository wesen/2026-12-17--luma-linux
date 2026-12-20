// The glasses on the stage. Every part that moves or glows shows a real setting.
import * as T from 'three'
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const bend = (x:number) => -.1 * x * x

/** Rounds the beveled edges but keeps the broad faces flat, so reflections stay clean. */
function polish(shape:T.BufferGeometry) {
  const geometry = toCreasedNormals(shape, .7), at = geometry.attributes.position, normal = geometry.attributes.normal
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i); b.fromBufferAttribute(at, i + 1); c.fromBufferAttribute(at, i + 2)
    c.sub(b); b.sub(a); b.cross(c).normalize()
    if (Math.abs(b.z) > .995) for (let k = 0; k < 3; k++) normal.setXYZ(i + k, b.x, b.y, b.z)
  }
  return geometry
}
/** Bends a flat shape round the face, turning its normals by the same curve. */
function wrap(geometry:T.BufferGeometry) {
  const at = geometry.attributes.position, normal = geometry.attributes.normal, n = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i)
    at.setZ(i, at.getZ(i) + bend(x))
    n.fromBufferAttribute(normal, i)
    n.x += .2 * x * n.z
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return geometry
}
function lensPath<P extends T.Path>(path:P, side:number, grow = 0):P {
  const x = (v:number) => side * v
  const g = grow
  path.moveTo(x(.22 - g), .22)
  path.bezierCurveTo(x(.24 - g), .36 + g, x(.5), .37 + g, x(.8), .375 + g)
  path.bezierCurveTo(x(1.15), .38 + g, x(1.42 + g), .39 + g, x(1.42 + g), .18)
  path.bezierCurveTo(x(1.42 + g), -.16, x(1.26 + g), -.43 - g, x(.88), -.44 - g)
  path.bezierCurveTo(x(.46 - g), -.45 - g, x(.24 - g), -.2, x(.22 - g), .22)
  return path
}
function brow() {
  const s = new T.Shape()
  s.moveTo(0, .4)
  const half = (k:number):[number, number, number, number, number, number][] => [
    [k * .5, .5, k * 1.1, .5, k * 1.52, .52], [k * 1.62, .5, k * 1.58, .22, k * 1.55, .08],
    [k * 1.5, -.22, k * 1.34, -.56, k * .88, -.57], [k * .4, -.58, k * .2, -.34, k * .14, -.06], [k * .1, .08, k * .05, .1, 0, .1],
  ]
  for (const c of half(1)) s.bezierCurveTo(...c)
  // Walk the other half backwards so the outline stays one loop.
  const mirror = half(-1), ends:[number, number][] = [[0, .4], ...mirror.map(c => [c[4], c[5]] as [number, number])]
  for (let i = mirror.length - 1; i >= 0; i--) {
    const c = mirror[i]
    s.bezierCurveTo(c[2], c[3], c[0], c[1], ...ends[i])
  }
  s.holes.push(lensPath(new T.Path(), 1), lensPath(new T.Path(), -1))
  return s
}
function temple() {
  const s = new T.Shape()
  s.moveTo(0, .47)
  s.lineTo(1.7, .4)
  s.bezierCurveTo(2.2, .38, 2.5, .2, 2.82, -.28)
  s.bezierCurveTo(2.86, -.38, 2.74, -.42, 2.68, -.34)
  s.bezierCurveTo(2.4, 0, 2.15, .13, 1.7, .16)
  s.lineTo(0, .12)
  return polish(new T.ExtrudeGeometry(s, {depth: .09, bevelSize: .022, bevelThickness: .022, bevelSegments: 4, curveSegments: 24}))
}
function picture(top:string, bottom:string) {
  const c = document.createElement('canvas')
  c.width = 8; c.height = 256
  const g = c.getContext('2d')!
  const fade = g.createLinearGradient(0, 0, 0, 256)
  fade.addColorStop(0, top); fade.addColorStop(1, bottom)
  g.fillStyle = fade
  g.fillRect(0, 0, 8, 256)
  g.fillStyle = 'rgba(12,8,32,.45)'
  for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 8, 2)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

export type Settings = {brightness:number, duty:number, film:number, volume:number, three:boolean, live:boolean}

export function makeTwin() {
  const twin = new T.Group()
  const shell = new T.MeshPhysicalMaterial({color: '#b9a4ea', metalness: 1, roughness: .17, iridescence: .85, iridescenceIOR: 1.7, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.25})
  const front = new T.Mesh(wrap(polish(new T.ExtrudeGeometry(brow(), {depth: .12, bevelSize: .025, bevelThickness: .03, bevelSegments: 5, curveSegments: 36}))), shell)
  front.position.z = -.06
  twin.add(front)

  const glass = new T.MeshPhysicalMaterial({color: '#2a1850', metalness: .1, roughness: .06, transparent: true, opacity: .3, side: T.DoubleSide, envMapIntensity: 1.6, depthWrite: false})
  const both = picture('#ff8fbb', '#ffd2a0'), leftEye = picture('#8ef0d8', '#4fb8e8'), rightEye = picture('#ff6fa6', '#ff9a7a')
  const screens:T.MeshBasicMaterial[] = []
  for (const side of [1, -1]) {
    // Forward is −Z, so the front of the glasses faces away from +Z.
    const lens = new T.Mesh(wrap(new T.ShapeGeometry(lensPath(new T.Shape(), side, .012), 40)), glass)
    lens.position.z = -.03
    lens.renderOrder = 2
    twin.add(lens)
    const shape = new T.ShapeGeometry(lensPath(new T.Shape(), side, -.05), 40)
    const at = shape.attributes.position, uv = shape.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, .5, (at.getY(i) + .42) / .78)
    const material = new T.MeshBasicMaterial({map: both, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false})
    const screen = new T.Mesh(wrap(shape), material)
    screen.position.z = .05
    screen.renderOrder = 1
    screens.push(material)
    twin.add(screen)

    const arm = new T.Mesh(temple(), shell)
    arm.rotation.y = -Math.PI / 2          // shape x runs back along +Z
    arm.position.set(side * 1.53 + .045, 0, bend(1.53))
    twin.add(arm)

    const eye = new T.Mesh(new T.CylinderGeometry(.045, .045, .05, 32), new T.MeshPhysicalMaterial({color: '#0b0720', roughness: .05, clearcoat: 1}))
    eye.rotation.x = Math.PI / 2
    eye.position.set(side * 1.49, .4, bend(1.49) - .09)
    twin.add(eye)
  }

  const waves:T.Mesh[][] = []
  const sound = new T.MeshBasicMaterial({color: '#8ef0d8', transparent: true, opacity: .75, depthWrite: false})
  for (const side of [1, -1]) {
    const set:T.Mesh[] = []
    for (let i = 0; i < 15; i++) {
      const arc = new T.Mesh(new T.TorusGeometry(.16 + i * .085, .0065, 6, 48, 1.5), sound)
      arc.rotation.z = side > 0 ? -.75 : Math.PI - .75
      arc.position.set(side * 1.6, .28, 1.25)
      arc.visible = false
      set.push(arc)
      twin.add(arc)
    }
    waves.push(set)
  }

  const now = {glow: 0, tint: 0}
  let goal:Settings = {brightness: 0, duty: .4, film: 0, volume: 0, three: false, live: false}
  return {
    group: twin,
    set(next:Settings) {
      goal = next
      screens[0].map = next.three ? rightEye : both       // +X is the wearer's right
      screens[1].map = next.three ? leftEye : both
      for (const side of waves) side.forEach((arc, i) => { arc.visible = next.live && i < next.volume })
    },
    tick(dt:number) {
      const ease = 1 - Math.exp(-dt * 7)
      now.glow += ((goal.live ? .05 + goal.brightness * (.35 + .65 * goal.duty) : 0) - now.glow) * ease
      now.tint += (goal.film - now.tint) * ease
      for (const s of screens) s.opacity = now.glow
      glass.opacity = .26 + .64 * now.tint
    },
  }
}
