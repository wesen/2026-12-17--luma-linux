// What grows here glows, and there are thousands of it. The card can ask twelve lamps for every pixel, but not thousands. So the light of all of them is added up beforehand, in a block of air around the visitor: 64 by 24 by 64 cells of 75 centimeters.
// A pixel looks into this block once, where it lies, and knows how much colored light arrives there. A second block with cells of three and a half meters does the same for the wide land, so that a wood lights its own mist from afar.
// The blocks are filled in small steps, a millisecond for every picture of a fast computer, whenever somebody has gone on a few meters. Nothing in them moves: what moves is one of the twelve lamps (stage.js, light).
import * as T from '../vendor/three.module.min.js'
import { color } from './palettes.js'
import { paints } from './pieces.js'
import { WIDE } from './thicket.js'
import { isMade } from './cast.js'
import { helpers } from './helpers.js'
import { grainsOf } from './charted.js'
import { groundOf, SOILS } from './soils.js'

const uni = value => ({ value }), MOST = 2, BUDGET = 1.1          // MOST: the brightest light that a cell can hold. BUDGET: milliseconds for every picture
export const NEAR = { n: 64, m: 24, cell: .75 }, FAR = { n: 64, m: 16, cell: 3.5 }

// #region lights
// The lights of one form, the finest of a cast: its glowing triangles, gathered into a few points. at: where, as a share of the size of the form. power: how large its glowing surface is, times how much it glows. A tall tree with lights all over gets one point for every stretch of it, at most twelve.
const known = new WeakMap()
export function lightsOf(cast) {
  const form = cast?.levels?.[0]?.form; if (!form) return null; if (known.has(form)) return known.get(form);          // a plant that is too small for every distance has no form at all
  const { place: P, who: W, index: I } = form, shines = new Map(), list = []
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2], look = W[2 * a] % 4096; let g = shines.get(look); if (g === undefined) shines.set(look, g = (paints[look]?.glow ?? 0) % 8); if (g < .05) continue
    const ux = (P[4 * b] - P[4 * a]) / 32767, uy = (P[4 * b + 1] - P[4 * a + 1]) / 32767, uz = (P[4 * b + 2] - P[4 * a + 2]) / 32767, vx = (P[4 * c] - P[4 * a]) / 32767, vy = (P[4 * c + 1] - P[4 * a + 1]) / 32767, vz = (P[4 * c + 2] - P[4 * a + 2]) / 32767
    list.push([(P[4 * a] + P[4 * b] + P[4 * c]) / 98301, (P[4 * a + 1] + P[4 * b + 1] + P[4 * c + 1]) / 98301, (P[4 * a + 2] + P[4 * b + 2] + P[4 * c + 2]) / 98301, .5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * g, look])
  }
  let out = null; for (let step = .22; list.length; step *= 1.6) {
    const all = new Map(); for (const [x, y, z, p, look] of list) { const key = `${Math.round(x / step)} ${Math.round(y / step)} ${Math.round(z / step)} ${look}`, q = all.get(key) ?? all.set(key, { x: 0, y: 0, z: 0, power: 0, look }).get(key); q.x += x * p; q.y += y * p; q.z += z * p; q.power += p }
    if (all.size > 12 && step < 2) continue; out = [...all.values()].filter(q => q.power > 0).map(q => ({ x: q.x / q.power, y: q.y / q.power, z: q.z / q.power, power: q.power, tint: paints[q.look].tint ?? 'light' })); break
  }
  known.set(form, out?.length ? out : null); return known.get(form)
}
const ROOT = Uint8Array.from({ length: 2048 }, (_, i) => Math.round(255 * Math.sqrt(i / 2047)))          // the card squares what it reads, so that dark places have small steps
// How far does a light of this power reach, and how bright is it close by?
const reachOf = power => Math.min(12, Math.max(1.3, 2.1 * Math.cbrt(power / .02))), brightOf = power => .62 * Math.min(1.7, (power / .05) ** .3)
// #endregion

// #region mats
// A living mat (soils.js) glows as well, and it lies in patches that only the card knows. Here the same noise is asked once more, so that the light lies where the mat does.
let grain = null; const tone = (x, y) => { grain ??= grainsOf().image.data; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => grain[4 * ((b & 255) * 256 + (a & 255))]; return ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v) / 255 }
const fbm = (x, y) => .58 * tone(x, y) + .28 * tone(x * 2.1 + 7, y * 2.1 + 7) + .14 * tone(x * 4.3 + 3, y * 4.3 + 3), MAT = SOILS.mat.way
// #endregion

// #region block
// One block of air. fill() is a generator, so that it can stop whenever the time is over.
class Block {
  constructor({ n, m, cell }) { Object.assign(this, { n, m, cell, sum: new Float32Array(3 * n * m * n), data: new Uint8Array(4 * n * m * n), at: new T.Vector4(0, -9999, 0, 0), size: new T.Vector3(n * cell, m * cell, n * cell), from: null }); const t = this.map = new T.Data3DTexture(this.data, n, m, n); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true }
  // Is this place still well inside of it?
  holds(x, y, z, version) { const { from, n, m, cell } = this; return from && this.version === version && Math.max(Math.abs(x - from[0]), Math.abs(z - from[2])) < n * cell * .085 && Math.abs(y - from[1]) < m * cell * .16 }
  *fill(x, y, z, version, lights) {
    const { n, m, cell, sum, data } = this, x0 = Math.round(x / cell - n / 2) * cell, y0 = Math.round(y / cell - m * .38) * cell, z0 = Math.round(z / cell - n / 2) * cell; this.from = [x, y, z]; this.version = version; sum.fill(0); let done = 0, many = 0
    for (const [lx, ly, lz, power, r, g, b] of lights(x0 + n * cell / 2, z0 + n * cell / 2, n * cell / 2)) {
      let reach = reachOf(power), bright = brightOf(power); const least = 1.35 * cell; if (reach < least) { bright *= (reach / least) ** 2; reach = least } if (++many % 64 === 0) yield
      const i0 = Math.max(0, Math.ceil((lx - reach - x0) / cell - .5)), i1 = Math.min(n - 1, Math.floor((lx + reach - x0) / cell - .5)), j0 = Math.max(0, Math.ceil((ly - reach - y0) / cell - .5)), j1 = Math.min(m - 1, Math.floor((ly + reach - y0) / cell - .5)), k0 = Math.max(0, Math.ceil((lz - reach - z0) / cell - .5)), k1 = Math.min(n - 1, Math.floor((lz + reach - z0) / cell - .5)), s = 1 / (reach * reach)
      for (let k = k0; k <= k1; k++) { const dz = z0 + (k + .5) * cell - lz; for (let j = j0; j <= j1; j++) { const dy = y0 + (j + .5) * cell - ly, e = dz * dz + dy * dy; let o = 3 * (n * (m * k + j) + i0); for (let i = i0; i <= i1; i++, o += 3) { const dx = x0 + (i + .5) * cell - lx, q = 1 - (e + dx * dx) * s; if (q > 0) { const w = bright * q * q; sum[o] += r * w; sum[o + 1] += g * w; sum[o + 2] += b * w } } } }
      done += (i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1); if (done > 6000) { done = 0; yield }
    }
    const k = 2047 / MOST; for (let v = 0, q = 0, o = 0; v < n * m * n; v++, q += 3, o += 4) { const r = sum[q] * k | 0, g = sum[q + 1] * k | 0, b = sum[q + 2] * k | 0; data[o] = ROOT[r > 2047 ? 2047 : r]; data[o + 1] = ROOT[g > 2047 ? 2047 : g]; data[o + 2] = ROOT[b > 2047 ? 2047 : b]; if ((v & 8191) === 8191) yield }
    this.map.needsUpdate = true; this.at.set(x0, y0, z0, many ? 1 : 0); this.many = many
  }
}
// #endregion

// #region gleam
// Both blocks of one stage. tend() is asked once for every picture.
export class Gleam {
  constructor(uniforms) { this.near = new Block(NEAR); this.far = new Block(FAR); Object.assign(uniforms, { gleamNear: uni(this.near.map), gleamFar: uni(this.far.map), gleamAt: uni([this.near.at, this.far.at]), gleamSize: uni([this.near.size, this.far.size]) }); this.work = []; this.version = 0 }
  // Every light within so many meters: what has grown (thicket.js), and casts that stand in the graph. As [x, y, z, power, r, g, b].
  *lights(stage, cx, cz, room) {
    const palettes = stage.palettes ?? [stage.palette], hue = (tint, r) => { const cache = this.hues ??= new Map(), key = `${JSON.stringify(tint)} ${r}`; if (!cache.has(key)) cache.set(key, color(tint, palettes[Math.min(r, palettes.length - 1)])); return cache.get(key) }
    for (const bed of stage.planted?.thicket.beds ?? []) {
      if (!bed.on) continue; const { cells: B, rows: R, form: F, made } = bed; if (helpers.many && !made.some(m => m && lightsOf(m))) continue
      for (let c = 0; c < B.length; c += 8) {
        if (Math.max(Math.abs(B[c] - cx), Math.abs(B[c + 2] - cz)) > room + B[c + 4] + 8) continue
        for (let r = B[c + 5], to = B[c + 6]; r < to; r++) {
          const m = made[F[r]] ?? (helpers.many ? null : bed.cast(F[r])), list = m && lightsOf(m); if (!list) continue; const o = r * WIDE, x = R[o], y = R[o + 1], z = R[o + 2], s = R[o + 3], a = R[o + 4], b = R[o + 5], d = R[o + 6], w = Math.sqrt(Math.max(0, 1 - a * a - b * b - d * d)), region = R[o + 9] % 64
          if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > room + 10) continue
          for (const l of list) { const u = 2 * (b * l.z - d * l.y), v = 2 * (d * l.x - a * l.z), q = 2 * (a * l.y - b * l.x), [red, green, blue] = hue(l.tint, region); yield [x + (l.x + w * u + b * q - d * v) * s, y + (l.y + w * v + d * u - a * q) * s, z + (l.z + w * q + a * v - b * u) * s, l.power * s * s, red, green, blue] }
        }
      }
    }
    for (const [shape, mesh] of stage.meshes) if (shape.label === 'cast' && isMade(shape)) {
      const list = lightsOf(shape); if (!list) continue; const { size } = shape
      for (const node of mesh.nodes) { const m = node.matrix; if (Math.max(Math.abs(m[12] - cx), Math.abs(m[14] - cz)) > room + 14) continue; const big = Math.hypot(m[4], m[5], m[6]) * size, region = stage.settings.regions ? stage.regionAt(m[12], m[14]) : 0
        for (const l of list) { const [x, y, z] = [l.x * size, l.y * size, l.z * size], [r, g, b] = hue(l.tint, region); yield [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], l.power * big * big, r, g, b] } }
    }
  }
  *both(...q) { yield* this.lights(...q); yield* this.mats(...q) }
  // The mats of the ground, as a light for every two meters of them.
  *mats(stage, cx, cz, room) {
    const { list } = stage.settings.regions ?? {}, { chart } = stage.charted ?? {}; if (!list || !chart) return; if (this.told !== list) { this.told = list; this.grounds = list.map(r => groundOf(r.ground)) } if (!this.grounds.some(g => g.soil.way === MAT || g.share && g.patch.way === MAT)) return
    const palettes = stage.palettes, { n, cell, x0, z0, height } = chart; for (let z = 2 * Math.ceil((cz - room) / 2); z < cz + room; z += 2) for (let x = 2 * Math.ceil((cx - room) / 2); x < cx + room; x += 2) {
      const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell); if (i < 0 || j < 0 || i >= n || j >= n || height[j * n + i] < chart.level) continue; const r = stage.regionAt(x, z), g = this.grounds[r]; if (!g) continue
      const other = g.share > .001 && fbm(x / Math.max(g.size, .5) + r * 7.7, z / Math.max(g.size, .5) + r * 7.7) > .74 - .44 * g.share, soil = other ? g.patch : g.soil; if (soil.way !== MAT) continue
      const live = Math.min(1, Math.max(0, (fbm(x * .16 + 3, z * .16 + 3) - .3) / .32)); if (live < .05) continue; const c = color(soil.light, palettes[Math.min(r, palettes.length - 1)]), k = .22 * live; yield [x, height[j * n + i] + .1, z, .035, c[0] * k, c[1] * k, c[2] * k]
    }
  }
  // Something else grows here now, or a form has just been made. At the start everything comes at once, so it waits for a moment of quiet.
  news() { this.late = performance.now() }
  tend(stage) {
    const { x, y, z } = stage.camera.position, now = performance.now(); if (this.late && (now - this.late > 400 || !this.near.from)) { this.version++; this.late = 0; this.hues = null } const { from } = this.near, first = !from; if (from && Math.hypot(x - from[0], z - from[2]) > 18) { this.hurry = true; this.work.length = 0 }
    for (const block of [this.near, this.far]) if (!block.holds(x, y, z, this.version) && !this.work.some(w => w.block === block)) this.work.push({ block, step: block.fill(x, y, z, this.version, block === this.near ? (cx, cz, room) => this.both(stage, cx, cz, room) : (cx, cz, room) => this.lights(stage, cx, cz, room)) })
    // On a computer that needs long for a picture, a few pictures more would be many seconds, so it may take a share of them. Whoever is suddenly somewhere else (a view that somebody has chosen) must not stand in the light of the place before.
    const took = now - (this.before ?? now), until = now + (first ? 400 : this.hurry ? 60 : Math.min(14, Math.max(BUDGET, .07 * took))); this.before = now; while (this.work.length && performance.now() < until) if (this.work[0].step.next().done) this.work.shift(); if (!this.work.length) this.hurry = false
    this.took = (this.took ?? 0) + performance.now() - now          // milliseconds so far, for whoever measures
  }
  dispose() { this.near.map.dispose(); this.far.map.dispose() }
}
// #endregion

// #region card
// How much colored light arrives at this point. It fades into the coarse block before the fine one ends.
export const GLEAM = `
uniform highp sampler3D gleamNear,gleamFar;uniform vec4 gleamAt[2];uniform vec3 gleamSize[2];
vec3 gleam(vec3 p){
  vec3 u=(p-gleamAt[0].xyz)/gleamSize[0],v=(p-gleamAt[1].xyz)/gleamSize[1],e=abs(u-.5),f=abs(v-.5);float a=gleamAt[0].w*smoothstep(.5,.40,max(e.x,max(e.y,e.z))),b=gleamAt[1].w*smoothstep(.5,.42,max(f.x,max(f.y,f.z)));vec3 c=vec3(0.);
  if(a>0.){vec3 q=textureLod(gleamNear,u,0.).rgb;c=q*q*a;}if(a<1.&&b>0.){vec3 q=textureLod(gleamFar,v,0.).rgb;c+=q*q*b*(1.-a);}
  return c*${MOST.toFixed(1)};
}`
// #endregion
