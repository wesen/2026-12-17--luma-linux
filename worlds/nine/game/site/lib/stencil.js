// What a building writes on itself: numbers, arrows and stripes, sprayed through a sheet of tin a long time ago. A sign is a thin plate in front of a wall, or on a floor, and only its paint is drawn.
//   sign(207, { height: 9 })          a number, nine meters high, that looks to the south
//   sign('arrow'), sign('stripes', { wide: 6 }), sign('stop')
// It lies a hand's breadth in front of whatever it is painted on. The hall paints its own numbers (vault.js), with the same digits.
import { part, asks, fail } from './core.js'
import { Sheet, shape } from './shapes.js'

const SIGNS = { arrow: -1, stripes: -2, stop: -3 }, WIDE = .69

// #region sign
// height: how high the digits are, in meters. wide: how long a row of stripes is. flat: true lays it on the floor, and it is read from the south. old: 0 is fresh paint, 1 is nearly gone. tint: the color of the paint.
export const sign = asks('sign', { height: 2, wide: 4, flat: false, old: .4, tint: 'foam' }, (what, { height, wide, flat, old, tint }) => {
  const n = typeof what === 'number' ? Math.max(0, Math.floor(what)) : SIGNS[what] ?? fail('E310', `there is no sign called '${what}'`, `It can be a number, or ${Object.keys(SIGNS).join(', ')}.`), w = n >= 0 ? WIDE * String(n).length : n === -2 ? wide / height : 1
  return part('sign').shape(face(w, height, flat)).marks('sign').grain(n).wear(old).tint(tint).shade(tint).tone('white')
})
const faces = new Map(), face = (w, h, flat) => { const key = `${w} ${h} ${flat}`; if (!faces.has(key)) faces.set(key, shape('sign', () => { const s = new Sheet(), a = w / 2 * h, b = h / 2, at = (x, y) => flat ? [x, .03, -y] : [x, y, .06]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.vertex(at(x * a, y * b), x * w / 2, y / 2); s.index.push(0, 1, 2, 0, 2, 3); return s })); return faces.get(key) }
// #endregion

// #region card
// The two numbers of a corner are heights of a digit, measured from the middle, and the fineness of the marks is the number itself.
export const SIGN = `
bool unpainted(vec2 q,float n,float old,vec2 spot){
  float e=max(fwidth(q.y),1e-5),on=0.;
  if(n>-.5)on=number_(q,n,e);
  else if(n>-1.5){float a=abs(q.x);on=max(step(a,.10)*step(q.y,.05)*step(-.42,q.y),step(a,.36-(q.y-.02)*.80)*step(.02,q.y));on*=step(.024,abs(q.y-.02)+step(.10,a));}
  else if(n>-2.5)on=step(.5,fract((q.x+q.y)*.9))*step(abs(q.y),.48);
  else{float r=length(q);on=max(step(abs(r-.38),.075),step(abs(dot(q,vec2(.7071,.7071))),.07)*step(r,.4))*step(.022,abs(q.x));}
  float worn=noise(spot*2.3)*.5+noise(spot*7.)*.3+noise(spot*19.)*.2;return on*smoothstep(old*.75-.05,old*.75+.05,worn+.12)<.5;
}`
// #endregion
