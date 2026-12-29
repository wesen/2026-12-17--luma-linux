// What is in a picture? The engine knows for every point how far away it is, and what stands there. This runs in the browser, and look.mjs prints the answer below each picture.
import * as T from '/vendor/three.module.min.js'
import { Stage, pass, screenPass } from '/lib/stage.js'

const W = 96, H = 60; export const LAND = .021, WATER = .013
const SMALL = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D shapes;uniform vec3 up;
vec3 unpack(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
void main(){vec4 s=texture(shapes,xy);o=vec4(s.z,s.w,dot(unpack(s.xy),up),1.);}`
const HUES = [[15, 'red'], [44, 'orange'], [68, 'yellow'], [165, 'green'], [198, 'turquoise'], [252, 'blue'], [300, 'violet'], [345, 'pink'], [361, 'red']]
const hueOf = (r, g, b) => { const most = Math.max(r, g, b), least = Math.min(r, g, b), d = most - least; if (most < 26) return 'black'; if (d / most < .13) return most > 170 ? 'white' : 'grey'; const h = 60 * (most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4); return HUES.find(([to]) => h < to)[1] }
let program; const targets = new Map()
/** What the engine knows about each point of the last picture, from its lower edge to the upper one: the number of what stands there, how far away it is, how much it faces up, and 1. */
export function known(stage, wide = W, high = H) {
  const card = Stage.card, e = stage.camera.matrixWorldInverse.elements, raw = new Float32Array(4 * wide * high), size = wide + 'x' + high; if (!targets.has(size)) targets.set(size, new T.WebGLRenderTarget(wide, high, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false })); program ??= screenPass(SMALL, { shapes: { value: null }, up: { value: new T.Vector3() } })
  pass(program, targets.get(size), { shapes: stage.drawn.B.main.texture[1], up: new T.Vector3(e[4], e[5], e[6]) }); card.readRenderTargetPixels(targets.get(size), 0, 0, wide, high, raw); card.setRenderTarget(null); return raw
}
/** pixels: the finished picture, 4 numbers for each point, from top to bottom. Gives shares in percent, and what is remarkable about them. */
export function see(stage, pixels, w, h) {
  const raw = known(stage)
  const n = { ground: 0, rock: 0, water: 0, near: 0, middle: 0, far: 0, sky: 0 }, hues = {}
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = 4 * (j * W + i), [who, far, flat] = [raw[q], raw[q + 1], raw[q + 2]], p = 4 * (Math.floor((H - 1 - j + .5) / H * h) * w + Math.floor((i + .5) / W * w)), hue = hueOf(pixels[p], pixels[p + 1], pixels[p + 2]); hues[hue] = (hues[hue] ?? 0) + 1
    n[far > 900 ? 'sky' : Math.abs(who - LAND) < 1e-4 ? flat > .7 ? 'ground' : 'rock' : Math.abs(who - WATER) < 1e-4 ? 'water' : far < 4 ? 'near' : far < 16 ? 'middle' : 'far']++
  }
  const share = v => Math.round(100 * v / W / H), parts = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, share(v)])), colors = Object.entries(hues).map(([k, v]) => [k, share(v)]).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]), told = []
  // Measured at the six places that open the guidebook: bare ground 21 to 29, near 5 to 16, middle 12 to 22, and no color above 65.
  if (parts.ground > 32) told.push(`${parts.ground}% is bare ground. Full places have 21 to 29.`); if (parts.rock > 46) told.push(`${parts.rock}% is bare rock.`)
  if (parts.near < 5) told.push(`Hardly anything is closer than 4 meters (${parts.near}%). Full places have 5 to 16.`)
  if (parts.middle < 9 && parts.water < 15) told.push(`Between 4 and 16 meters there is little (${parts.middle}%). Full places have 12 to 22.`)
  if (colors[0]?.[1] > 69) told.push(`Nearly all of it is ${colors[0][0]} (${colors[0][1]}%). A second color should answer it.`)
  return { parts, colors, told }
}
export const line = ({ parts: p, colors, told }) => `bare ground ${String(p.ground).padStart(2)}  rock ${String(p.rock).padStart(2)}  water ${String(p.water).padStart(2)} | near ${String(p.near).padStart(2)}  middle ${String(p.middle).padStart(2)}  far ${String(p.far).padStart(2)} | sky ${String(p.sky).padStart(2)} %   ${colors.slice(0, 4).map(c => c.join(' ')).join(', ')}${told.length ? '\n             -> ' + told.join(' ') : ''}`
