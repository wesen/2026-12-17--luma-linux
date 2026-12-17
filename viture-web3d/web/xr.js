import * as THREE from 'three'

export const GLASSES_DIAG_FOV = 52
const ZERO_PARALLAX_M = 4
const {degToRad: RAD, radToDeg: DEG} = THREE.MathUtils

// These are the two verified fullscreen layouts of this Ultra.
export function ultraStereo() {
  if (innerHeight === 1200 && [1920, 3840].includes(innerWidth)) return innerWidth === 3840
  return undefined
}

// Vertical FOV that keeps a 52° diagonal for any aspect ratio (29° at 16:10).
function vfovForAspect(aspect) {
  return DEG(2 * Math.atan(Math.tan(RAD(GLASSES_DIAG_FOV / 2)) / Math.hypot(aspect, 1)));
}

// ---------------------------------------------------------------------------
export function createView(state, testMode = false) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: testMode });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);   // black = see-through on the glasses

  const camera = new THREE.PerspectiveCamera(29, 1.6, 0.05, 100);  // = the user's head
  camera.focus = ZERO_PARALLAX_M;
  scene.add(camera);

  const stereo = new THREE.StereoCamera();
  stereo.aspect = 1;   // camera.aspect is already set per eye

  const optics = stereoControls(state, camera)
  const size = new THREE.Vector2();
  function render() {
    renderer.getSize(size);
    const w = size.x, h = size.y;
    optics.sync(w, h)
    if (state.stereo) {
      camera.aspect = (w / 2) / h;
      camera.fov = vfovForAspect(camera.aspect);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      stereo.eyeSep = state.ipdMm / 1000;
      stereo.update(camera);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, w / 2, h);
      renderer.setViewport(0, 0, w / 2, h);
      renderer.render(scene, stereo.cameraL);       // left half -> left eye
      renderer.setScissor(w / 2, 0, w / 2, h);
      renderer.setViewport(w / 2, 0, w / 2, h);
      renderer.render(scene, stereo.cameraR);       // right half -> right eye
      renderer.setScissorTest(false);
    } else {
      camera.aspect = w / h;
      camera.fov = vfovForAspect(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setViewport(0, 0, w, h);
      renderer.render(scene, camera);
    }
  }

  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight))
  return {renderer, camera, scene, render, optics}
}

// A fixed increment in reciprocal metres moves each image by a fixed distance.
// At 1920x1200 per eye and 63 mm IPD this is 0.914 CSS pixels per tap.
function stereoControls(state, camera) {
  const step = 0.0125
  const defaultPower = 1 / ZERO_PARALLAX_M
  // Parallel projection axes at zero inverse distance. Keep the existing near limit.
  const farLimit = -defaultPower / step
  const nearLimit = defaultPower / (2 * step)
  const initialIpd = THREE.MathUtils.clamp(Math.round(state.ipdMm), 54, 74)
  state.ipdMm = initialIpd
  let adjustment = 0
  let calibrating = false
  let hideTimer
  let lastShift = 0
  const panel = document.createElement('div')
  panel.id = 'optics'
  document.body.append(panel)

  function show() {
    clearTimeout(hideTimer)
    panel.classList.toggle('calibrating', calibrating)
    panel.replaceChildren()
    const distance = camera.focus === Infinity ? '∞' : camera.focus.toFixed(2) + ' m'
    for (let i = 0; i < (state.stereo ? 2 : 1); i++) {
      const eye = document.createElement('div')
      const label = document.createElement('output')
      label.textContent = state.stereo
        ? 'Convergence ' + distance + '   ·   IPD ' + state.ipdMm + ' mm'
        : 'Mono   ·   IPD ' + state.ipdMm + ' mm   ·   V for stereo'
      eye.append(label)
      if (calibrating) {
        const target = document.createElement('div')
        target.className = 'target'
        const help = document.createElement('p')
        help.textContent = ', nearer   . farther     [ ] IPD\n0 reset     C close'
        eye.append(target, help)
      }
      panel.append(eye)
    }
    if (!calibrating) hideTimer = setTimeout(() => panel.replaceChildren(), 2000)
  }

  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return
    const key = event.key.toLowerCase()
    if (![',', '.', '[', ']', '0', 'c'].includes(key) || event.repeat) return
    event.preventDefault()
    if (key === 'c') calibrating = !calibrating
    if (key === '0') {
      adjustment = 0
      state.ipdMm = initialIpd
    }
    if (key === '[' || key === ']') {
      state.ipdMm = THREE.MathUtils.clamp(state.ipdMm + (key === '[' ? -1 : 1), 54, 74)
    }
    if (state.stereo && (key === ',' || key === '.')) {
      adjustment = THREE.MathUtils.clamp(adjustment + (key === ',' ? 1 : -1), farLimit, nearLimit)
    }
    camera.focus = adjustment === farLimit ? Infinity : 1 / (defaultPower + adjustment * step)
    show()
  })

  function sync(w, h) {
    if (panel.childElementCount && panel.childElementCount !== (state.stereo ? 2 : 1)) show()
    // Keep the HTML overlay and target at the projection of the original 4 m reticle.
    const focalPx = Math.hypot(w / 2, h) / (2 * Math.tan(RAD(GLASSES_DIAG_FOV / 2)))
    const shift = state.stereo ? -focalPx * state.ipdMm / 2000 * adjustment * step : 0
    if (shift !== lastShift) {
      document.documentElement.style.setProperty('--left-shift', shift + 'px')
      lastShift = shift
    }
  }
  return {sync, get calibrating() { return calibrating }}
}

export class BridgeGlasses {
  constructor(url, syncView, notify) {
    this.syncView = syncView; this.notify = notify;
    this.name = 'bridge';
    this.url = url;
    this.ws = null; this.open = false; this.stopped = true;
    this.last = null; this.lastAt = 0;
    this.remote = null; this.displayMode = null;
    this.count = 0; this.rate = 0; this._rateAt = performance.now();
  }
  start() { this.stopped = false; this.connect(); }
  stop() { this.stopped = true; clearTimeout(this._retry); if (this.ws) this.ws.close(); }
  connect() {
    if (this.stopped) return;
    let ws;
    try { ws = new WebSocket(this.url); } catch { this._retry = setTimeout(() => this.connect(), 1500); return; }
    this.ws = ws;
    ws.onopen = () => { this.open = true; };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'pose') {
        this.last = m; this.lastAt = performance.now(); this.count++;
      } else if (m.type === 'hello') {
        this.remote = m.source; this.dof = m.dof; this.displayMode = m.display_mode;
        this.syncView(m.display_mode);
      } else if (m.type === 'ack') {
        this.displayMode = m.display_mode;
        this.notify(`${m.cmd.replace('_', ' ')}: ${m.ok ? 'done' : 'failed'}`);
        if (m.cmd === 'display_mode' && m.ok) this.syncView(m.display_mode);
      }
    };
    ws.onclose = () => {
      this.open = false; this.ws = null; this.last = null;
      if (!this.stopped) this._retry = setTimeout(() => this.connect(), 1500);
    };
    ws.onerror = () => {};
  }
  send(obj) {
    if (this.open) { this.ws.send(JSON.stringify(obj)); return true; }
    this.notify('Bridge not connected'); return false;
  }
  recenter() { this.send({ cmd: 'recenter' }); }
  resetTracking() { this.send({ cmd: 'reset_tracking' }); }
  setDisplayMode(mode) { this.send({ cmd: 'display_mode', mode }); }
  update(dt, now) {
    if (now - this._rateAt >= 1000) { this.rate = this.count; this.count = 0; this._rateAt = now; }
  }
  pose() { return this.last; }
  status() {
    const now = performance.now();
    if (!this.open) return ['bad', `Bridge offline · run viture_bridge.py (${this.url})`];
    if (!this.last) return ['warn', 'Bridge connected · waiting for pose'];
    if (now - this.lastAt > 500) return ['warn', `No pose for ${((now - this.lastAt) / 1000).toFixed(1)} s`];
    const who = this.remote === 'sim' ? 'simulated' : 'Luma Ultra';
    if (this.last.s === 1) return ['warn', `Bridge · ${who} · tracking unstable`];
    return ['ok', `Bridge · ${who} · ${this.rate}/s · ${this.displayMode || '?'}`];
  }
}
