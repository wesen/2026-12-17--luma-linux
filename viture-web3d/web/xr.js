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

  const optics = stereoControls(state)
  const size = new THREE.Vector2();
  function render() {
    renderer.getSize(size);
    const w = size.x, h = size.y;
    optics.sync()
    if (state.stereo) {
      camera.aspect = (w / 2) / h;
      camera.fov = vfovForAspect(camera.aspect);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // Scale disparity about the fixed four-metre plane, then translate the
      // viewports independently. Keep scissor rectangles fixed at the seam.
      stereo.eyeSep = optics.separation;
      stereo.update(camera);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, w / 2, h);
      renderer.setViewport(optics.x, optics.y, w / 2, h);
      renderer.render(scene, stereo.cameraL);       // left half -> left eye
      renderer.setScissor(w / 2, 0, w / 2, h);
      renderer.setViewport(w / 2 - optics.x, -optics.y, w / 2, h);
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

// Offsets are CSS pixels per eye. Positive means left image right/up,
// right image left/down. CSS uses downward Y, WebGL uses upward Y.
const STORAGE = 'luma.optics'
const clamp = THREE.MathUtils.clamp

export function stereoControls(state) {
  const defaults = {x: 0, y: 0, depth: 100, ipd: clamp(Math.round(state.ipdMm), 54, 74)}
  // Limit horizontal cropping to 5% of each 1920 px eye on this Ultra.
  // Bound vertical cropping to under 1% of a 1200-line image per edge.
  const bounds = {x: [-96,96], y: [-10,10], depth: [0,100], ipd: [54,74]}
  const settings = {...defaults, plain: false}
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE))
    for (const [key, [min,max]] of Object.entries(bounds)) {
      if (Number.isInteger(saved?.[key])) settings[key] = clamp(saved[key], min, max)
    }
    settings.plain = saved?.plain === true
  } catch { /* A blocked or malformed store must not prevent rendering. */ }
  if (new URLSearchParams(location.search).has('ipd')) settings.ipd = defaults.ipd
  state.ipdMm = settings.ipd

  let calibrating = false
  let preview = false
  let hideTimer
  let savedMessage = ''
  const panel = document.createElement('div')
  panel.id = 'optics'
  document.body.append(panel)

  function separation() {
    return state.ipdMm / 1000 * settings.depth / 100
  }

  function show() {
    clearTimeout(hideTimer)
    panel.classList.toggle('calibrating', calibrating)
    panel.replaceChildren()
    if (calibrating) panel.style.pointerEvents = 'auto'
    else panel.style.removeProperty('pointer-events')
    for (let i = 0; i < (state.stereo ? 2 : 1); i++) {
      const eye = document.createElement('div')
      const label = document.createElement('output')
      label.textContent = state.stereo
        ? `X ${settings.x} px   Y ${settings.y} px   ·   Depth ${settings.depth}%   ·   IPD ${state.ipdMm} mm`
        : `Mono   ·   IPD ${state.ipdMm} mm   ·   V for stereo`
      eye.append(label)
      if (calibrating) {
        const target = document.createElement('div')
        target.className = 'target'
        eye.append(target)
        if (state.stereo && preview) {
          const focalPx = Math.hypot(innerWidth / 2, innerHeight) / (2 * Math.tan(RAD(GLASSES_DIAG_FOV / 2)))
          for (const z of [2,8]) {
            const marker = document.createElement('div')
            marker.className = 'depth-marker'
            marker.textContent = z + ' m'
            marker.style.top = z === 2 ? '35%' : '65%'
            const offset = focalPx * separation() / 2 * (1 / z - 1 / ZERO_PARALLAX_M)
            marker.style.marginLeft = (i ? -offset : offset) + 'px'
            eye.append(marker)
          }
        }
        const help = document.createElement('p')
        help.textContent = ', . X (Shift ×10)    ↑ ↓ Y    [ ] IPD    G text\n− + depth    0 flat    T preview    Shift+0 reset\nEnter save    C close'
        const status = document.createElement('small')
        status.textContent = savedMessage || 'Per eye   ·   +X inward   ·   +Y left image up'
        help.append(status)
        eye.append(help)
      }
      panel.append(eye)
    }
    if (!calibrating) hideTimer = setTimeout(() => panel.replaceChildren(), 2000)
  }

  function syncOverlay() {
    const x = state.stereo ? settings.x : 0
    const y = state.stereo ? settings.y : 0
    const root = document.documentElement.style
    document.documentElement.classList.toggle('plain-text', settings.plain)
    root.setProperty('--left-shift', x + 'px')
    root.setProperty('--left-y', -y + 'px')
  }
  let previousStereo = state.stereo
  syncOverlay()
  addEventListener('resize', () => { if (calibrating) show() })
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return
    // Shift changes the printed character on these physical keys.
    const shifted = {Comma: ',', Period: '.', Digit0: '0'}
    const key = (event.shiftKey && shifted[event.code]) || event.key.toLowerCase()
    const horizontal = key === ',' || key === '.'
    if (![',', '.', '[', ']', '0', 'c', 'g', '-', '=', '+'].includes(key) &&
        !(calibrating && ['arrowup', 'arrowdown', 'enter', 't'].includes(key))) return
    event.preventDefault()
    if (event.repeat && (!horizontal || event.shiftKey)) return
    savedMessage = ''
    if (key === 'c') {
      calibrating = !calibrating
      preview = false
    }
    if (key === 't') preview = !preview
    settings.ipd = state.ipdMm
    if (key === 'g') settings.plain = !settings.plain
    if (key === '0' && event.shiftKey) Object.assign(settings, defaults)
    else if (key === '0') settings.depth = 0
    if (key === 'enter') {
      try {
        localStorage.setItem(STORAGE, JSON.stringify(settings))
        savedMessage = 'Saved on this browser'
      } catch { savedMessage = 'Unable to save in this browser' }
    }
    function change(name, delta) {
      const [min,max] = bounds[name]
      settings[name] = clamp(settings[name] + delta, min, max)
    }
    if (key === '[' || key === ']') change('ipd', key === '[' ? -1 : 1)
    if (state.stereo) {
      if (horizontal) change('x', (key === '.' ? 1 : -1) * (event.shiftKey ? 10 : 1))
      if (key === 'arrowup' || key === 'arrowdown') change('y', key === 'arrowup' ? 1 : -1)
      // At a 2 m target and 63 mm IPD, 5% changes disparity by 0.914 px per eye.
      if (key === '-' || key === '=' || key === '+') change('depth', key === '-' ? -5 : 5)
    }
    state.ipdMm = settings.ipd
    syncOverlay()
    show()
  })

  return {
    get x() { return settings.x },
    get y() { return settings.y },
    get separation() { return separation() },
    get calibrating() { return calibrating },
    get depth() { return settings.depth },
    /** Like the minus and plus keys. Kept only when the wearer saves with C and Enter. */
    set depth(percent) { settings.depth = clamp(Math.round(percent), ...bounds.depth) },
    sync() {
      if (previousStereo === state.stereo) return
      previousStereo = state.stereo
      syncOverlay()
      if (panel.childElementCount) show()
    }
  }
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
