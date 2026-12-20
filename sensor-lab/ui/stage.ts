// Dusk over a still sea. The sun is up while the glasses are connected, and the
// hills roll in from the horizon as the motion sensor feels them.
import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {makeTwin, type Settings} from './twin'
import type {Pose} from './link'

const ROW_SECONDS = .25, ROWS = 72, SIDE = 26, SPACING = 1.05, FAR = -70
const PALETTE = `
  const vec3 NIGHT = vec3(.0065, .0035, .026), DUSK = vec3(.085, .028, .24), ROSE = vec3(.92, .185, .4), APRICOT = vec3(1., .5, .24);
  vec3 sky(float h, float day) {
    vec3 c = mix(APRICOT * .72, ROSE * .5, smoothstep(-.01, .06, h));
    c = mix(c, DUSK, smoothstep(.025, .15, h));
    c = mix(c, NIGHT, smoothstep(.1, .27, h));
    vec3 dark = mix(DUSK * .42, NIGHT, smoothstep(-.02, .3, h));
    return mix(dark, c, day);
  }`

export function createStage(canvas:HTMLCanvasElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, .1, 400)
  camera.position.set(0, 1.25, 8.4)
  camera.lookAt(0, 1.45, 0)
  const day = {value: 0}, sunAt = {value: -.12}

  const heavens = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: {day, sunAt},
    vertexShader: `varying vec3 dir; void main(){ dir = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `varying vec3 dir; uniform float day, sunAt; ${PALETTE}
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(dir);
        vec3 c = sky(d.y, day);
        vec2 s = (vec2(atan(d.x, -d.z), asin(d.y)) - vec2(0., sunAt)) / .128;
        float r = length(s), edge = fwidth(r);
        float disk = 1. - smoothstep(1. - edge, 1. + edge, r);
        float cut = clamp(.3 - s.y * .42, 0., .62) * step(s.y, .34), f = fract(s.y * 6.5), w = fwidth(s.y * 6.5);
        disk *= 1. - cut / max(cut, .001) * smoothstep(0., w, f) * (1. - smoothstep(cut - w, cut, f)) * step(.001, cut);
        vec3 sun = mix(vec3(.98, .16, .4), vec3(1., .69, .34), smoothstep(-.95, .75, s.y));
        c += ROSE * .13 * exp(-max(r - 1., 0.) * 2.2) * day;
        c = mix(c, sun, disk * smoothstep(-.02, .0, d.y) * (.25 + .75 * day));
        vec2 cell = vec2(atan(d.x, -d.z) * 90., d.y * 90.), id = floor(cell);
        float star = step(.9885, hash(id)) * smoothstep(.16, .0, length(fract(cell) - .5)) * smoothstep(.12, .3, d.y);
        gl_FragColor = vec4(c + star * .55 * (1. - .55 * day), 1.);
      }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(1, 64, 48), heavens)
  dome.frustumCulled = false
  dome.renderOrder = -10
  scene.add(dome)

  // The chrome reflects this same sky, so it changes color at sunrise too.
  const studio = new T.Scene()
  studio.add(new T.Mesh(new T.SphereGeometry(20, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, uniforms: {},
    vertexShader: `varying vec3 dir; void main(){ dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 dir; ${PALETTE}
      void main(){ vec3 d = normalize(dir);
        vec3 c = d.y > 0. ? sky(d.y * .9, 1.) * 1.5 : mix(ROSE * .34, NIGHT * 2., smoothstep(0., -.35, d.y));
        c += vec3(1., .72, .5) * 7. * smoothstep(.93, .99, dot(d, normalize(vec3(-.55, .62, .62))));
        c += vec3(.35, .95, .85) * 3. * smoothstep(.95, .99, dot(d, normalize(vec3(.85, .25, .45))));
        gl_FragColor = vec4(c, 1.); }`,
  })))
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(studio, .01).texture

  // Left hills: acceleration. Right hills: turning. Newest at the horizon.
  const columns = SIDE * 2 + 1
  const heights = new Float32Array(columns * ROWS)
  const field = new T.DataTexture(heights, columns, ROWS, T.RedFormat, T.FloatType)
  field.needsUpdate = true
  const slide = {value: 0}
  const land = new T.BufferGeometry()
  const spots = new Float32Array(columns * ROWS * 3), faces:number[] = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < columns; c++) {
    spots.set([c, r, 0], (r * columns + c) * 3)
    if (r && c) { const i = r * columns + c; faces.push(i - columns - 1, i - 1, i, i - columns - 1, i, i - columns) }
  }
  land.setAttribute('position', new T.BufferAttribute(spots, 3))
  land.setIndex(faces)
  const ground = new T.Mesh(land, new T.ShaderMaterial({
    uniforms: {field: {value: field}, slide, day},
    vertexShader: `uniform sampler2D field; uniform float slide; varying vec2 cell; varying float high, away; varying vec3 spot;
      void main(){
        high = texelFetch(field, ivec2(position.xy), 0).r;
        float side = position.x - ${SIDE}.;
        spot = vec3(side * (1. + abs(side) * .035), high, ${FAR}. + (position.y + slide) * ${SPACING});
        cell = position.xy;
        vec4 v = viewMatrix * vec4(spot, 1.);
        away = -v.z;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform float day; varying vec2 cell; varying float high, away; varying vec3 spot; ${PALETTE}
      void main(){
        vec2 w = fwidth(cell), g = abs(fract(cell - .5) - .5) / max(w, vec2(1e-4));
        float line = (1. - min(min(g.x, g.y) / 1.15, 1.)) * (1. - smoothstep(.35, .9, max(w.x, w.y)));
        vec3 haze = sky(.0, day);
        float far = smoothstep(16., 76., away);
        vec3 sea = mix(NIGHT * 1.6, DUSK * .34, smoothstep(0., 3.2, high) + far * .5);
        float glint = exp(-pow(spot.x / (1.1 + away * .075), 2.)) * smoothstep(6., 60., away) * day;
        sea += ROSE * glint * .42;
        vec3 ink = mix(mix(vec3(.12, .62, .58), ROSE * .9, .35 + .5 * far), APRICOT * 1.25, smoothstep(.5, 3.4, high));
        vec3 c = mix(sea, ink * (.28 + .72 * day), line * (.34 + .4 * smoothstep(.1, 1.5, high)));
        c = mix(c, haze * .55, smoothstep(44., 80., away) * .75);
        gl_FragColor = vec4(c, 1.);
      }`,
  }))
  ground.frustumCulled = false
  scene.add(ground)

  const mount = new T.Group(), twin = makeTwin()
  mount.position.set(0, 1.92, 0)
  mount.scale.setScalar(.82)
  mount.add(twin.group)
  scene.add(mount)
  scene.add(new T.HemisphereLight('#ffd9c4', '#2b1a66', .7))
  const key = new T.DirectionalLight('#ffc79a', 1.6)
  key.position.set(-3, 5, 6)
  scene.add(key)

  // Where the headset has been over the last few seconds.
  const TRAIL = 260, path = new Float32Array(TRAIL * 3), shade = new Float32Array(TRAIL * 3)
  for (let i = 0; i < TRAIL; i++) { const k = (1 - i / TRAIL) ** 2; shade.set([1 * k, .45 * k, .62 * k], i * 3) }
  const trailShape = new T.BufferGeometry()
  trailShape.setAttribute('position', new T.BufferAttribute(path, 3))
  trailShape.setAttribute('color', new T.BufferAttribute(shade, 3))
  const trail = new T.Line(trailShape, new T.LineBasicMaterial({vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false}))
  trail.frustumCulled = false
  mount.add(trail)

  // What the camera sees hangs in the page above. These lines tie it to the lens.
  const beam = new T.BufferGeometry()
  beam.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3))
  const beams = new T.LineSegments(beam, new T.LineBasicMaterial({color: '#ffc894', transparent: true, opacity: 0, depthWrite: false}))
  beams.frustumCulled = false
  scene.add(beams)
  let screen:DOMRect | undefined, floor = 0, resting = false
  const corner = new T.Vector3(), lens = new T.Vector3()
  function drawBeams() {
    const at = beam.attributes.position
    lens.set(0, .3, -.12)
    twin.group.localToWorld(lens)
    ;[[screen!.left, screen!.bottom], [screen!.right, screen!.bottom]].forEach(([x, y], i) => {
      corner.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(11).add(camera.position)
      at.setXYZ(i * 2, lens.x, lens.y, lens.z)
      at.setXYZ(i * 2 + 1, corner.x, corner.y, corner.z)
    })
    at.needsUpdate = true
  }

  const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, samples: 4}))
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), .2, .6, .9)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  let budget = 2.6e6, slow = 0
  function resize() {
    const w = innerWidth, h = innerHeight
    const ratio = Math.min(devicePixelRatio, Math.sqrt(budget / (w * h)), 2)
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(ratio)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.fov = w / h < 1 ? 58 : 34
    // Controls cover the lower part, so raise the horizon above them.
    camera.setViewOffset(w, h, 0, h * .085, w, h)
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()

  const facing = {yaw: Math.PI + .42, pitch: .1}, hold = {...facing}
  let behind = false
  const rest = () => { if (screen) { hold.yaw = 0; hold.pitch = .08; return } hold.yaw = behind ? -.38 : Math.PI + .42; hold.pitch = behind ? .16 : .1 }
  let drag:{x:number, y:number}|undefined
  canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY}; canvas.setPointerCapture(e.pointerId) })
  canvas.addEventListener('pointermove', e => {
    if (!drag) return
    hold.yaw += (e.clientX - drag.x) * .006
    hold.pitch = T.MathUtils.clamp(hold.pitch + (e.clientY - drag.y) * .005, -.7, .9)
    drag = {x: e.clientX, y: e.clientY}
  })
  canvas.addEventListener('pointerup', () => { drag = undefined })
  canvas.addEventListener('dblclick', rest)

  const aim = new T.Quaternion(), place = new T.Vector3(), stand = new T.Vector3()
  let live = false, steady = false, rowAt = 0, previous = 0, since = 0
  const still = [0, 0, 0]               // slow average: gravity, in whatever unit the sensor uses
  let pending:number[][] = []
  function pushRow(now:number) {
    heights.copyWithin(columns, 0, columns * (ROWS - 1))
    for (let i = 0; i < SIDE; i++) {
      const s = pending[Math.floor(i * pending.length / SIDE)]
      const shake = s ? Math.hypot(s[0] - still[0], s[1] - still[1], s[2] - still[2]) / (Math.hypot(...still) || 1) * 11 : 0
      const turn = s ? Math.hypot(s[3], s[4], s[5]) * 1.9 : 0
      const rise = T.MathUtils.smoothstep(i, 1, 10) * (.62 + .38 * Math.sin(i * 2.4) ** 2)
      const soft = (v:number) => 5.2 * (1 - Math.exp(-Math.max(0, v - .05) / 2.2)) * rise
      heights[SIDE - 1 - i] = soft(shake)
      heights[SIDE + 1 + i] = soft(turn)
    }
    heights[SIDE] = 0
    pending = []
    rowAt = now
    field.needsUpdate = true
  }
  function frame(now:number) {
    // Sixty a second is enough on a 120 Hz panel. The camera needs the time more, and the hand finder most.
    if (now - previous < (screen ? resting ? 95 : 30 : 15)) return
    const dt = Math.min((now - previous) / 1000, .1)
    // Built-in graphics may be busy with the glasses. Trade sharpness for smoothness.
    slow += (dt * 1000 - slow) * .02
    if (!screen && slow > 21 && budget > 1.6e6) { budget *= .75; slow = 14; resize() }
    previous = now
    const ease = 1 - Math.exp(-dt * (calm ? 30 : 1.5))
    day.value += ((live ? steady ? 1 : .55 : 0) - day.value) * ease
    sunAt.value += ((live ? steady ? .098 : .0 : -.16) - sunAt.value) * ease
    if (pending.length && now - rowAt >= ROW_SECONDS * 1000) pushRow(now)
    slide.value = calm ? 0 : Math.min((now - rowAt) / (ROW_SECONDS * 1000), 1)
    const swing = 1 - Math.exp(-dt * 9)
    facing.yaw += (hold.yaw - facing.yaw) * swing
    facing.pitch += (hold.pitch - facing.pitch) * swing
    let size = .82
    stand.set(0, 1.92, 0)
    if (screen) {                          // stand in the gap between the picture and the controls
      const top = screen.bottom + 24, gap = Math.max(floor - top, 40)
      corner.set((screen.left + screen.right) / innerWidth - 1, 1 - (top + gap * .46) / innerHeight * 2, .5).unproject(camera).sub(camera.position)
      stand.copy(corner).multiplyScalar((1 - camera.position.z) / corner.z).add(camera.position)
      const tall = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - 1)
      size = T.MathUtils.clamp(gap / innerHeight * tall * .62, .12, .6)
    }
    mount.position.lerp(stand, swing * .6)
    mount.scale.setScalar(mount.scale.x + (size - mount.scale.x) * swing * .6)
    const shine = beams.material as T.LineBasicMaterial
    shine.opacity += ((screen ? .5 : 0) - shine.opacity) * swing * .4
    if (screen) drawBeams()
    mount.rotation.set(facing.pitch, facing.yaw, 0, 'XYZ')
    const follow = 1 - Math.exp(-dt * 28)
    twin.group.quaternion.slerp(aim, follow)
    twin.group.position.lerp(place, follow)
    twin.tick(dt)
    since += dt
    if (live && since > 1 / 50) {
      since = 0
      path.copyWithin(3, 0, (TRAIL - 1) * 3)
      path.set([place.x, place.y + .42, place.z], 0)
      trailShape.attributes.position.needsUpdate = true
    }
    composer.render()
  }
  renderer.setAnimationLoop(frame)

  let first = true
  return {
    pose({p, q}:Pose) {
      aim.set(q[1], q[2], q[3], q[0]).normalize()
      place.fromArray(p).multiplyScalar(14).clampLength(0, 1.3)
      if (first) { for (let i = 0; i < TRAIL; i++) path.set([place.x, place.y + .42, place.z], i * 3); first = false }
    },
    imu(samples:number[][]) {
      const settled = still.some(v => v)
      for (const s of samples) for (let k = 0; k < 3; k++) still[k] += (s[k] - still[k]) * (settled ? .004 : 1)
      pending.push(...samples)
    },
    set(next:Settings, isSteady:boolean) { live = next.live; steady = isSteady; twin.set(next) },
    rest(on:boolean) { resting = on },
    /** Looks up at a picture on the page, or goes back to center stage. */
    watch(rect?:DOMRect, below = innerHeight) { const was = !!screen; screen = rect; floor = below; if (was !== !!rect) rest() },
    flip() { behind = !behind; rest(); return behind },
    renderer,
  }
}
