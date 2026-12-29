export const LIVELY = `
uniform vec4 stir,lure,hush,board;
float coin_(float a,float b){return fract(sin(a*127.1+b*311.7)*43758.5453);}
float lively(float g,vec3 root,vec3 p,float along,float luck_,vec3 who_){
  float m=floor(g*.125+.0001),s=g-8.*m;if(m>9.5&&m<10.5){float cell=floor(along),own_=coin_(fract(along)*91.3,cell),busy=step(.74,coin_(cell,floor(time*.45+5.*fract(cell*.381))));return s*mix(.07,1.,mix(step(.64,coin_(own_,floor(time*.13+own_*7.))),step(.5,coin_(own_,floor(time*6.5))),busy));}
  if(m<.5||m>6.5)return g;
  if(m<1.5){float w=fract(time*.14+distance(root.xz,lure.xy)*.026+.05*luck_),own_=step(.94,fract(luck_*37.+time*(.05+.05*luck_)));return s*min(1.,.10+.45*own_+max(exp(-7.*w),.55*exp(-12.*fract(w+.86))));}
  if(m<2.5){float to_=distance(p.xz,board.xy);if(to_<board.z)return s*(.16+.84*exp(-8.*fract((to_+.8*max(p.y,0.))*.055+time*.32+.6*luck_)));float w=fract(along*3.+time*.32+luck_)-.5;return s*(.20+.80*exp(-70.*w*w));}
  if(m<3.5)return s*mix(.30,1.,hush.w)*smoothstep(.5*hush.z,hush.z+.3,distance(p.xz,hush.xy)+.25*hush.z*(luck_-.5))*(.82+.18*sin(time*.9+luck_*40.+p.y*2.));
  if(m<4.5){float b=.5+.5*sin(time*.7+luck_*6.2832+along*12.);return s*(.34+.66*b*b);}
  if(m<5.5)return s*(.90+.10*sin(time*3.+luck_*60.))*(1.-.75*step(.965,fract(sin(floor(time*13.)+luck_*91.7)*4375.85))*step(.80,fract(time*.07+luck_*3.)));
  float close=1.-smoothstep(.8,4.6,distance(p,who_-vec3(0.,1.2,0.))),wind_=pow(.5+.5*sin(p.x*.13+p.z*.09-time*.55+1.7*sin(p.z*.05+time*.11)),7.);
  return s*(.20+.80*max(close,.85*wind_));
}
`

export function leadsOf(world) {
  const wood = world.places.find(p => p.key === 'forest'), at = wood && world.wonders.find(w => w.key === 'elders')?.at; return { board: at ? [...at, 1.6 * wood.radius] : [0, 0, 0] }
}
