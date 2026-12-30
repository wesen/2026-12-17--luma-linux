// Builds the program of the path tracer for one scene. How a surface is painted is not written again here: that text comes out of worlds/lib/stage.js,
// so a leaf, a cap or the trail has the same colours and marks in both pictures. Only the light is new (light.glsl).
//   node shader.mjs bloom     writes trace.comp, live.comp and scene.txt into scenes/bloom/
import { readFileSync, writeFileSync } from 'node:fs'
import { WORDS } from '../worlds/lib/stage.js'
import { landsAt, toWay } from '../worlds/luma/valley.js'

const name = process.argv[2] ?? 'bloom', here = new URL('.', import.meta.url), at = new URL(`scenes/${name}/`, here)
const scene = JSON.parse(readFileSync(new URL('scene.json', at))), { uniforms: U } = scene
const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`stage.js has changed: "${from}" … "${to}" is not there`); return text.slice(a, b) }
const f = v => { const s = Number(v ?? 0).toPrecision(8); return /[.e]/.test(s) ? s : s + '.' }
const SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4 }
const literal = (type, v) => type === 'float' ? f(v) : `${type}(${Array.from({ length: SIZE[type] }, (_, i) => f(v?.[i])).join(',')})`
// What the page sets from outside becomes a fixed number, as it was at the moment of the export.
const fixed = new Set(), consts = text => text.replace(/uniform\s+(?:highp\s+)?(\w+)\s+([^;]+);/g, (all, type, names) => {
  if (!SIZE[type]) return ''
  return names.split(',').map(n => {
    const [, id, many] = n.trim().match(/^(\w+)(?:\[(\d+)\])?$/); if (fixed.has(id) || ['eye', 'time'].includes(id)) return ''; fixed.add(id)
    return many ? `const ${type} ${id}[${many}]=${type}[${many}](${Array.from({ length: many }, (_, i) => literal(type, U[id]?.[i])).join(',')});` : `const ${type} ${id}=${literal(type, U[id])};`
  }).join('')
})
const shared = consts(WORDS.SHARED).replace(/precision highp float;/, '')
const clouds = cut(WORDS.SURFACE, 'float cloudShade(', '\n}') + '\n}\n'
const crown = cut(WORDS.SURFACE, 'vec3 leafOf', '// #endregion')
const paint = cut(WORDS.SURFACE, 'vec2 q=vec2(vLocal.x', '// #region light').replaceAll('-(viewMatrix*vec4(vP,1.)).z', 'length(vP-eye)')
// The strokes of the pen, tied to the surface and not to the display (as in worlds/luma/eyes.js).
const pen = (cut(WORDS.SURFACE, 'float ruled(', '// #endregion') + cut(WORDS.SURFACE, 'float paceOf(', '// #region crown')).replace(/noise\(gl_FragCoord\.xy \/ \(gap \* 7\.\)\)/, 'noise(vec2(u, w) * 11.)').replace(/\bgap\b/g, 'GAP')
const sky = consts(WORDS.SKY.slice(WORDS.SHARED.length)).replace(/layout\(location=\d\) out/g, '').replace(/\bin vec3 ray;/, 'vec3 ray;').replace('void main()', 'void paintSky()')
const stage = `${shared}
vec3 vP,vN,vTint,vShade,vTip,vLocal;vec2 vRaw,vPace,vAt;vec4 vData;float footprint;const float perPixel=${f(2 * Math.tan(scene.view.wide * Math.PI / 360) / scene.view.W)};
const float tread=0.;const vec3 steps[24]=vec3[24](${Array(24).fill('vec3(0)').join(',')});
#define fwidth(x) footprint
#define gl_FragCoord vec4(gl_GlobalInvocationID.xy,0.,1.)
${clouds}${crown}
float GAP=6.;
${pen}
// In: everything above. Out: the colour in light, the colour in shadow, and the normal where the marks bend it.
void paint(float look,float aged,float glow,inout vec3 n,out vec3 tint_,out vec3 shade_,out float polish_){
  ${paint}
  tint_=mix(tint,mix(c_water,c_deep,.4),river);shade_=shade;polish_=polish;
}
${sky}`
const read = file => readFileSync(new URL(file, here), 'utf8'), light = read('light.glsl'); if (!light.includes('//STAGE')) throw new Error('light.glsl has no place for the stage')
// While one walks, smooth random numbers come out of the same table as in the page (worlds/luma/detail.js). For pictures they are worked out.
const table = text => { const now = text.replace(/float noise\(vec2 p\)\{[^}]*\}/, 'layout(binding=14) uniform sampler2D numbers;float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(numbers,(i+f+.5)/256.,0.).r;}'); if (now === text) throw new Error('the noise of stage.js has changed'); return now }
for (const [file, how] of [['trace.comp', t => t], ['live.comp', table]]) writeFileSync(new URL(file, at), read(file).replace('//LIGHT', () => light.replace('//STAGE', () => how(stage)).replace(/WATER_Y/g, f(scene.water ?? -999))))

const { eye, turn, view, meshes } = scene, { a, b, t } = landsAt(toWay(eye[0], eye[2]).part), KINDS = { surface: 0, glass: 1, beam: 2, other: 3 }
writeFileSync(new URL('scene.txt', at), [`${view.W} ${view.H} ${view.wide * Math.PI / 180} ${f(U.time)} ${f(U.wind)} ${a.id} ${b.id} ${f(t)}`, eye.join(' '), turn.join(' '), meshes.length,
  ...meshes.map(m => [KINDS[m.kind], +!!m.ownData, +!!m.ownInk, +!!m.near, m.corners, m.triangles, m.vertexAt, m.indexAt, m.instances, m.rowsAt, /^medusa/.test(m.label) ? 3 : m.still || m.lean ? 1 : 0, f(m.still), f(m.lean), f(m.mid), m.label.replace(/\s+/g, '_') || '-'].join(' '))].join('\n') + '\n')
