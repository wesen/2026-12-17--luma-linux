// What the wearer sees. Black is transparent on the glasses, so everything here is
// drawn in light. The card follows whatever is selected on the laptop.
import '@fontsource-variable/martian-mono/wdth.css'
import './view.css'
import '../../viture-web3d/web/optics.css'
import * as T from 'three'
import {createView} from '../../viture-web3d/web/xr.js'
import {connect, onChange, onPose, peek, spell, type Pose} from './link'

// Every 3D mode of the glasses is two pictures side by side, 1080 or 1200 lines tall.
const wide = () => innerWidth > innerHeight * 3
const state = {stereo: wide(), ipdMm: Number(new URLSearchParams(location.search).get('ipd')) || 63}
const {renderer, camera, scene, render} = createView(state)
addEventListener('resize', () => { state.stereo = wide(); shown = ''; deal() })
addEventListener('keydown', e => {
  if (e.key === 'v') state.stereo = !state.stereo
  if (e.key === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
})

const ROSE = '#ff7fae', APRICOT = '#ffc894', MINT = '#7deccf', SHELL = '#fff2ea'
function words(text:string, size:number, color = SHELL) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, px = 120
  // A sturdy face: thin strokes vanish against a bright room.
  const font = `500 ${px}px 'Martian Mono Variable', monospace`
  g.font = font; g.fontStretch = 'condensed'
  const lines = text.split('\n')
  c.width = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 40
  c.height = px * 1.3 * lines.length
  g.font = font; g.fontStretch = 'condensed'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'
  lines.forEach((l, i) => g.fillText(l, c.width / 2, px * 1.3 * (i + .5)))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(size * c.width / px, size * c.height / px), new T.MeshBasicMaterial({map, transparent: true, blending: T.AdditiveBlending, depthWrite: false}))
  return sign
}

// The room: fixed in space, so any tracking error shows as movement.
const room = new T.Group()
scene.add(room)
const grid = new T.GridHelper(16, 32, ROSE, '#6b4bd0')
grid.position.y = -1.2
room.add(grid)
const sun = new T.Group()
for (let i = 0; i < 15; i++) {
  const y = 1 - i / 7.5, half = Math.sqrt(Math.max(0, 1 - y * y)) * 1.5
  const bar = new T.Mesh(new T.PlaneGeometry(half * 2, .16 - i * .0075), new T.MeshBasicMaterial({color: new T.Color(APRICOT).lerp(new T.Color(ROSE), i / 14)}))
  bar.position.set(0, y * 1.5, 0)
  sun.add(bar)
}
sun.position.set(0, .35, -9)
room.add(sun)
for (const [meters, x] of [[1, -.5], [2, .6], [4, -1.1]]) {
  const post = new T.Group()
  const ring = new T.Mesh(new T.TorusGeometry(.11, .006, 8, 48), new T.MeshBasicMaterial({color: MINT}))
  const label = words(`${meters} m`, .09 * Math.sqrt(meters), MINT)
  label.position.y = -.22
  post.add(ring, label)
  post.position.set(x, -.25, -meters)
  room.add(post)
}

// The card: fixed in front of the eyes.
const card = new T.Group()
card.position.z = -2
camera.add(card)
let shown = ''
function deal() {
  const lab = peek(), row = lab.rows.find(r => r.key === lab.focus)
  const getter = lab.functions.find(f => f.row === lab.focus && f.setting && !f.args.length)
  const value = getter ? spell(lab, getter, lab.settings[getter.setting]) : ''
  const next = [lab.phase, lab.linked, lab.camera, lab.focus, value, lab.steady].join('|')
  if (next === shown || !row) return
  shown = next
  for (const old of [...card.children] as T.Mesh[]) {
    old.geometry?.dispose()
    ;(old.material as T.MeshBasicMaterial)?.map?.dispose()
    card.remove(old)
  }
  const put = (thing:T.Object3D, x:number, y:number, layer = 0) => { thing.position.set(x, y, 0); thing.layers.set(layer); card.add(thing) }
  const tracking = row.group === 'Tracking'
  room.visible = tracking || lab.phase !== 'running'
  if (lab.phase !== 'running') return put(words('Waiting for the glasses to start', .05), 0, -.3)
  if (!lab.steady && tracking) return put(words('Hold still while tracking settles', .05, APRICOT), 0, -.3)
  if (tracking) return put(words(row.title, .03), 0, -.42)
  put(words(value ? `${row.title}\n${value}` : row.title, .05), 0, .3)
  if (['brightness', 'duty'].includes(row.key)) {
    for (let i = 0; i < 9; i++) put(new T.Mesh(new T.PlaneGeometry(.13, .24), new T.MeshBasicMaterial({color: new T.Color().setScalar(((i + .4) / 8.4) ** 2.2)})), (i - 4) * .14, 0)
    put(words('Count the steps you can tell apart', .03), 0, -.24)
  } else if (row.key === 'film') put(words('Look through the lenses\nat something bright', .045, APRICOT), 0, -.02)
  else if (row.key === 'volume') put(words('Play something, and listen', .045, APRICOT), 0, 0)
  else if (row.key === 'camera') put(words(lab.camera ? 'The camera is on\nLook at the laptop' : 'The camera is off', .045, lab.camera ? APRICOT : SHELL), 0, -.02)
  else if (row.key === 'mode') {
    // Layers 1 and 2 belong to the left and right eye of THREE.StereoCamera.
    put(words('L', .24, MINT), -.2, 0, 1)
    put(words('R', .24, ROSE), .2, 0, 2)
    put(words(state.stereo ? 'Left eye: L only. Right eye: R only.' : 'One picture for both eyes', .03), 0, -.24)
  }
}

let pose:Pose|undefined
onPose(p => { pose = p })
onChange(deal)
void document.fonts.load("500 40px 'Martian Mono Variable'").then(() => { shown = ''; deal() })
void connect()
renderer.setAnimationLoop(() => {
  if (pose) {
    const {p, q} = pose
    camera.position.fromArray(p)
    camera.quaternion.set(q[1], q[2], q[3], q[0]).normalize()
  }
  render()
})
