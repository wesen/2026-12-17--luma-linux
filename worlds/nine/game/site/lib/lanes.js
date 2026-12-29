// Ways that have been laid. A table of the land says how trodden a place is, but not which way the way runs there. For plates and gratings one has to know it: how many meters it is along the way, how many to its side, and in which direction it goes.
// So every square meter near a way holds four numbers: the meters along it, the meters beside it, to the right above zero, the angle of the way, and half of its width. A pixel asks the four squares around it, and each of them goes on straight from where it lies. So edges are straight, and bends are round.
import * as T from '../vendor/three.module.min.js'

const CELL = 1, BESIDE = 1.6          // BESIDE: so many meters beyond its edge a way is still known, for a channel, and for what lies next to it

// #region lanes
// ways: [{ kind, points: [{ x, z, wide, deck }] }]. What hangs in the air is not laid on the ground. Where two ways meet, the wider one goes on, and the other one ends at its edge.
export function lanesOf(ways, { x0, z0, side }) {
  const n = Math.ceil(side / CELL) + 1, data = new Float32Array(4 * n * n), least = new Float32Array(n * n).fill(1e9); for (let i = 3; i < data.length; i += 4) data[i] = 0
  ways.forEach(({ kind, points }, number) => {
    if (kind !== 'trodden') return; let gone = 37 * number
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1], b = points[k], dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz); if (long < 1e-6) continue; const from = gone; gone += long; if (b.deck && b.cut === undefined) continue
      const w = (b.wide ?? 2.4) / 2, reach = w + BESIDE + CELL, ux = dx / long, uz = dz / long, angle = Math.atan2(uz, ux), i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) / CELL)), i1 = Math.min(n - 1, Math.ceil((Math.max(a.x, b.x) + reach - x0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) / CELL)), j1 = Math.min(n - 1, Math.ceil((Math.max(a.z, b.z) + reach - z0) / CELL))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = x0 + i * CELL - a.x, pz = z0 + j * CELL - a.z, along = px * ux + pz * uz, t = Math.min(long, Math.max(0, along)), far = Math.hypot(px - ux * t, pz - uz * t) - w, q = j * n + i; if (far > BESIDE + CELL || far >= least[q]) continue
        least[q] = far; data[4 * q] = from + along; data[4 * q + 1] = pz * ux - px * uz; data[4 * q + 2] = angle; data[4 * q + 3] = w
      }
    }
  })
  const map = new T.DataTexture(data, n, n, T.RGBAFormat, T.FloatType); map.minFilter = map.magFilter = T.NearestFilter; map.needsUpdate = true; return { map, at: new T.Vector4(x0, z0, CELL, n) }
}
// #endregion

// #region card
// lane(p) gives x: meters along the way, y: meters beside its middle, z: half of its width, or 0 where there is none, w: its angle.
// lay_() draws it: a strip of gratings (kind 1) or plates (kind 2) between two angles of steel. With a channel (cable), a lid with slots runs along its right side. Twelve meters in a second, pulses run below the lid, always the same way, one for every 54 meters.
export const LANES = `
uniform highp sampler2D lanes;uniform vec4 lanesAt;
vec4 lane(vec2 p){
  vec2 q=(p-lanesAt.xy)/lanesAt.z,i=floor(q),f=q-i;if(i.x<0.||i.y<0.||i.x>=lanesAt.w-1.||i.y>=lanesAt.w-1.)return vec4(0.);ivec2 b=ivec2(i),near_=ivec2(floor(q+.5));vec4 one=texelFetch(lanes,near_,0);
  if(one.w<=0.)for(int k=0;k<4&&one.w<=0.;k++){near_=b+ivec2(k&1,k>>1);one=texelFetch(lanes,near_,0);}if(one.w<=0.)return vec4(0.);
  vec2 d=(q-vec2(near_))*lanesAt.z,a=vec2(cos(one.z),sin(one.z));float u0=one.x+dot(d,a);vec3 sum=vec3(0.);
  for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);vec4 t=texelFetch(lanes,b+o,0);vec2 e=(f-vec2(o))*lanesAt.z,c=vec2(cos(t.z),sin(t.z));float u=t.x+dot(e,c),w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y);if(t.w>0.&&abs(u-u0)<1.2)sum+=vec3(u,t.y+e.y*c.x-e.x*c.y,1.)*w;}
  return sum.z>.001?vec4(sum.xy/sum.z,one.w,one.z):vec4(u0,one.y+d.y*a.x-d.x*a.y,one.w,one.z);
}
void lay_(vec4 l,float kind,bool cable,vec3 tint,vec3 life,float px,vec2 g,inout vec3 base,inout vec3 dark,inout vec3 n,inout float coat){
  float u=l.x,v=l.y,w=l.z,edge=w-abs(v),k=fbm(g*.6);float side_=cable?.30:0.;if(edge<-.10-side_*step(0.,v)||w<=0.)return;vec2 a=vec2(cos(l.w),sin(l.w));vec3 see3=normalize(eye-vP);vec2 look_=-see3.xz/max(see3.y,.16),into=vec2(dot(look_,a),look_.y*a.x-look_.x*a.y);
  if(edge<0.){                                              // beside it: a shadow, and on the right the channel
    if(cable&&v>0.){float c=-edge-.02,lid=abs(fract(u/.12)-.5)*.12,joint=abs(fract(u/1.5)-.5)*1.5;if(c>0.&&c<.26){float slot=step(lid,.022)*step(abs(c-.13),.085),b=fract(u/54.-time/4.5),run=smoothstep(1.,.99,b)*exp(-(1.-b)*9.);base=mix(tint*(.62+.3*k),vec3(.01),max(slot,.9*stroke(min(joint,min(c,.26-c)),.010,px)));dark=base*.5;n=vec3(0.,1.,0.);float see=seen(.12,px);shines(life,(.13+1.15*run)*mix(.30,slot,see));scratch_=max(slot*see,stroke(min(joint,min(c,.26-c)),.010,px));return;}}
    base*=.45;return;
  }
  float seam=0.,t=(.80+.42*k);vec3 c;n=vec3(0.,1.,0.);
  if(kind<1.5){                                             // gratings, each as long as a step and a half
    float i=floor(u/1.5),f=(fract(u/1.5)-.5)*1.5;vec4 h=dots(vec2(i,71.));seam=stroke(min(.75-abs(f),abs(abs(v)-w*.5+.5*w)),.012,px);
    if(h.x<.14){vec2 z=abs(fract(vec2(u,v)/.17+.5*vec2(mod(floor(v/.17),2.),0.))-.5)*.17;c=tint*t*(.60+.55*seen(.17,px)*step(z.x*2.6+z.y,.045));}else if(h.x<.17)c=vec3(.012);else c=grate_(vec2(v,u),px,into.yx,tint*t*(.85+.35*h.y),life,h.z,.052);if(h.y<.22)n=normalize(n+.30*vec3((h.z-.5)*a.x,0.,(h.z-.5)*a.y));
  }else{                                                    // plates: two beside each other, not quite even, with bolts at their corners
    float s=step(0.,v),x=u+.9*s,i=floor(x/2.),f=(fract(x/2.)-.5)*2.;vec4 h=dots(vec2(i,73.+s*4.));float y=abs(v)-w*.5;seam=stroke(min(1.-abs(f),abs(v)),.010,px);vec2 z=abs(fract(vec2(u,v)/.17+.5*vec2(mod(floor(v/.17),2.),0.))-.5)*.17;c=tint*t*(.62+.30*h.x);if(h.y<.55)c*=.92+.40*seen(.17,px)*step(z.x*2.6+z.y,.042);
    vec2 bolt=vec2(1.-abs(f)-.10,w*.5-abs(y)-.10);seam=max(seam,.8*step(abs(length(bolt)-.028),.010)*seen(.06,px));n=normalize(n+.16*vec3(a.x*(h.z-.5)-a.y*(h.w-.5),0.,a.y*(h.z-.5)+a.x*(h.w-.5)));if(h.w<.12){float q=abs(length(vec2(f,y))-.16);seam=max(seam,stroke(q,.012,px));}
  }
  c*=mix(1.,.80+.36*noise(vec2(u*.9,v*5.)),.8);if(edge<.055){c=tint*(.95+.2*k);seam=stroke(abs(edge-.055),.012,px);}base=mix(c,vec3(.012),.92*seam);scratch_=seam;dark=base*.5;coat=max(coat*.35,.55*smoothstep(.62,.68,fbm(g*.41+5.))*step(1.5,kind));
}
`
// #endregion
