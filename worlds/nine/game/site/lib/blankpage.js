// A blank page: white paper, and on it one thing, drawn by the press of Ninety-Nine as in its mornings, black lines on white. No ground, no fog, no hills, no lantern. For the storeroom, for sheets, and for whatever stands alone.
//   place('Ninety-Nine').gloom(page({ dark }))          and then empty(stage), as soon as the stage is there
import * as T from '../vendor/three.module.min.js'
import { ninetynine } from './ninetynine.js'

// What lies behind everything: nothing. The same tone as paper.
class Nothing {
  constructor(uniforms) { this.uniforms = uniforms; this.group = new T.Group(); this.group.name = 'nothing' }
  build(common, uniforms, shared) {
    this.leave(); const m = this.mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.ShaderMaterial({ ...common, side: T.BackSide, depthWrite: false, uniforms, vertexShader: 'uniform vec3 eye;out vec3 vP;void main(){vP=eye+position*600.;vec4 p=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}', fragmentShader: `${shared}\nin vec3 vP;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;void main(){outColor=vec4(vec3(1.),0.);outShape=vec4(0.,0.,0.,1000.);outHint=vec4(8./255.,0.,0.,.02);}` }))
    m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = 90; this.group.add(m); return this.group
  }
  to() { return this } tend() {} blocks() {}
  leave() { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null } }
}
export function page({ seed = 1, dark } = {}) {
  const look = ninetynine({ seed, dark, rain: 0, oxen: 0, dread: 0 }), clear = t => look.shared(t).replace(/float murk\(float d,float y\)\{[^\n]*\}/, () => 'float murk(float d,float y){return 0.;}')
  return Object.create(Object.getPrototypeOf(look), { ...Object.getOwnPropertyDescriptors(look), shared: { value: clear }, vault: { value: new Nothing(look.uniforms) }, name: { value: look.name + ', blank' } })
}
// Whatever a stage brings along by itself goes away. A stage with a hand of its own is a second picture for the look (ninetynine.js, tell): nobody holds a lantern into it.
export const empty = stage => { stage.land.visible = stage.water.visible = stage.motes.visible = false; if (!Object.hasOwn(stage, 'hand')) stage.hand = Object.getPrototypeOf(stage).hand; return stage }
