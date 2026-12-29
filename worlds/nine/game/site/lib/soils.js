// Soils. What the ground of a region looks like from nearby and from afar: litter, moss, sand with ripples, cracked mud, shell, and the rock that shows wherever it is steep.
// A soil is a few names of colors and the number of a drawing. The drawing itself runs on the card, once for every pixel of the land (charted.js). Nothing in here draws.
import { fail, kindOf, nearest } from './core.js'

// #region soils
// Each soil: which drawing it is (way), its color, a lighter one for what catches the light, and a darker one for what lies in the shade. All three are names of palette colors, so the same litter is green and brown in one region and violet in another.
export const SOILS = {
  turf:    { way: 0, tint: 'lawn', light: 'mint', shade: 'under', says: 'short grass in tufts, with darker patches' },
  moss:    { way: 1, tint: 'moss', light: 'mint', shade: 'under', says: 'cushions, close to each other' },
  litter:  { way: 2, tint: 'under', light: 'wood', shade: 'deep', says: 'fallen leaves in layers, and twigs' },
  sand:    { way: 3, tint: 'wood', light: 'foam', shade: 'stain', says: 'ripples in the dust, and some pebbles' },
  mud:     { way: 4, tint: 'stain', light: 'haze', shade: 'bark', says: 'wet ground with puddles' },
  dry:     { way: 5, tint: 'wood', light: 'foam', shade: 'stain', says: 'mud that has dried and cracked into plates' },
  shell:   { way: 6, tint: 'foam', light: 'light', shade: 'petal', says: 'growth lines, one behind the other' },
  pearl:   { way: 6, tint: 'foam', light: 'light', shade: 'petal', says: 'the same ground, for whoever does not want to speak of the Stem' },
  basins:  { way: 7, tint: 'petal', light: 'foam', shade: 'slate', says: 'shallow basins with pale rims' },
  plates:  { way: 8, tint: 'turf', light: 'stain', shade: 'under', says: 'rusty plates between the grass' },
  heath:   { way: 9, tint: 'moss', light: 'petal', shade: 'under', says: 'low cushions in two colors, with small flowers' },
  stone:   { way: 10, tint: 'stone', light: 'foam', shade: 'slate', says: 'bare rock with cracks and lichen' },
  gravel:  { way: 11, tint: 'stone', light: 'foam', shade: 'slate', says: 'small round stones' },
  // What lies on the floor of a building that nobody has ever told to stop (gloom.js). It has no color, except for whatever lives in it: that is the light color, and it glows.
  slabs:    { way: 12, tint: 'stone', light: 'mint', shade: 'slate', says: 'large plates of concrete with joints, gratings, covers and painted lines' },
  grating:  { way: 13, tint: 'stone', light: 'mint', shade: 'dark', says: 'bars of steel, and below them pipes, cables, and sometimes a light' },
  concrete: { way: 14, tint: 'stone', light: 'foam', shade: 'slate', says: 'concrete as it was cast, with the marks of its boards' },
  rubble:   { way: 15, tint: 'stone', light: 'foam', shade: 'dark', says: 'broken concrete, with iron sticking out of it' },
  oxide:    { way: 16, tint: 'slate', light: 'stone', shade: 'dark', says: 'iron dust in ripples, and in spikes that lean towards the Stem' },
  lint:     { way: 17, tint: 'slate', light: 'stone', shade: 'dark', says: 'flakes of insulation and ends of wire, in layers' },
  mat:      { way: 18, tint: 'dark', light: 'mint', shade: 'dark', says: 'something black that lives, with veins of light that run together into knots' },
  mire:     { way: 19, tint: 'slate', light: 'mint', shade: 'dark', says: 'black water with a skin on it, and mud between' },
  // The ground of a valley in which nearly nothing is drawn (ninetynine.js, which also brings wet_ and marked_: a puddle, and a line).
  wetland:  { way: 20, tint: 'stone', light: 'foam', shade: 'dark', says: 'wet earth, with a puddle here and there' },
  pebbles:  { way: 21, tint: 'foam', light: 'foam', shade: 'dark', says: 'pale round stones of a river' },
  tufts:    { way: 22, tint: 'stone', light: 'foam', shade: 'dark', says: 'short grass, in tufts' },
  skin:     { way: 23, tint: 'foam', light: 'foam', shade: 'dark', says: 'something smooth and white that gets goose bumps' },
}
export const ROCKS = {
  beds:    { way: 0, tint: 'stone', light: 'foam', shade: 'slate', stain: 'stain', says: 'layers of different thickness, broken into blocks' },
  pillars: { way: 1, tint: 'slate', light: 'stone', shade: 'ridge', stain: 'moss', says: 'upright columns' },
  shell:   { way: 2, tint: 'foam', light: 'light', shade: 'petal', stain: 'stain', says: 'smooth, with growth lines' },
  earth:   { way: 3, tint: 'wood', light: 'straw', shade: 'bark', stain: 'moss', says: 'a bank of earth with roots and stones in it' },
  bank:    { way: 7, tint: 'wood', light: 'stone', shade: 'dark', stain: 'dark', says: 'a wall of earth, empty, with a root or a stone in it' },
  // Land that rises in blocks (gloom.js): what one sees on its sides.
  facade:   { way: 4, tint: 'stone', light: 'foam', shade: 'slate', stain: 'slate', says: 'storeys with windows, pipes and openings, as on the walls of the hall' },
  slats:    { way: 5, tint: 'stone', light: 'foam', shade: 'slate', stain: 'slate', says: 'slats of steel between posts' },
  cast:     { way: 6, tint: 'stone', light: 'foam', shade: 'slate', stain: 'slate', says: 'plates of concrete, with what has run down from every joint' },
}
// What a trodden way is made of. A name of a color alone is a path that feet have made. cable: a channel along its edge, through which the pulse of the building runs (dark.js).
export const LAID = { trodden: 0, grate: 1, plates: 2 }
// #endregion

// #region ground
// The ground of one region: { soil: 'litter', patch: 'moss', share: .4, size: 7, rock: 'beds', way: 'wood' }. A soil can also be written with colors of its own: { soil: { kind: 'sand', tint: 'petal' } }.
// share: how much of the land the second soil covers, in patches that are size meters wide. way: the color of a trodden trail, or what has been laid there: 'grate', 'plates', or { kind: 'plates', cable: true }.
const USUAL = { soil: 'turf', patch: null, share: .4, size: 8, rock: 'beds', way: 'wood' }
const laid = way => kindOf(way) === 'object' ? { tint: way.tint ?? 'stone', kind: way.kind in LAID ? way.kind : fail('E563', `a way cannot be '${way.kind}'`, `It can be ${Object.keys(LAID).join(', ')}.`), cable: !!way.cable } : way in LAID ? { tint: 'stone', kind: way, cable: false } : { tint: way, kind: 'trodden', cable: false }
const pick = (table, what, word) => {
  const { kind = null, ...own } = kindOf(what) === 'object' ? what : { kind: what }, name = kind ?? Object.keys(table)[0]
  if (!Object.hasOwn(table, name)) { const near = nearest(String(name), Object.keys(table)); fail('E563', `there is no ${word} called '${name}'`, near ? `Did you mean '${near}'?` : `There are ${Object.keys(table).join(', ')}.`) }
  return { ...table[name], ...own }
}
export function groundOf(given = {}) {
  const g = { ...USUAL, ...(kindOf(given) === 'string' ? { soil: given } : given) }; for (const k of Object.keys(g)) if (!(k in USUAL)) fail('E563', `the ground of a region has no '${k}'`, `It can have ${Object.keys(USUAL).join(', ')}.`)
  const soil = pick(SOILS, g.soil, 'soil'); return { soil, patch: g.patch === null ? soil : pick(SOILS, g.patch, 'soil'), share: g.patch === null ? 0 : g.share, size: g.size, rock: pick(ROCKS, g.rock, 'rock'), way: laid(g.way) }
}
// #endregion

// #region drawing
// How the card draws them. g is the place on the map in meters, and px how many meters one pixel shows there. A drawing whose strokes would be narrower than two pixels fades into its mean color, so far land is calm.
// Everything here changes four things: base, the color in the light, dark, the color in the shade, n, the way that the surface faces, and coat, how wet it is.
export const DRAWN = `
// Things that lie strewn about: in every square cell there may be one, turned at random. Gives x and y, the place on the thing from -1 to 1, z, a number of its own, and w, how high it lies, or -1 if there is nothing here.
vec4 strewn(vec2 g,float cell,float share,vec2 size,float kind){
  vec2 q=g/cell,base_=floor(q-.5);vec4 best=vec4(0.,0.,0.,-1.);
  for(int k=0;k<4;k++){vec2 i=base_+vec2(k&1,k>>1);vec4 h=dots(i+kind*17.);if(h.w>share)continue;vec2 d=q-i-.5-(h.xy-.5)*.7;float a=h.z*6.283,c=cos(a),s=sin(a);d=vec2(d.x*c+d.y*s,d.y*c-d.x*s)/(size*(.7+.6*h.x));if(max(abs(d.x),abs(d.y))<1.&&h.y>best.w)best=vec4(d,fract(h.z*7.31+h.x),h.y);}
  return best;
}
// The nearest edge between cells that have grown around points: cracks, plates, pebbles. x: how far it is to the edge, as a share of the cell, y and z: numbers of the cell, w: how far to its middle.
vec4 cracked(vec2 p){
  vec2 i=floor(p),f=p-i,mine=vec2(0.),way_=vec2(0.);float d=9.;vec2 id=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),h=dots(i+o).xy*.8+.1,r=o+h-f;float e=dot(r,r);if(e<d){d=e;way_=r;mine=o;id=i+o;}}
  float edge=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=mine+vec2(x,y),h=dots(i+o).xy*.8+.1,r=o+h-f;vec2 b=r-way_;if(dot(b,b)>.0001)edge=min(edge,dot(.5*(way_+r),normalize(b)));}
  vec2 h=dots(id+3.).xy;return vec4(edge,h,sqrt(d));
}
// The same, where it is large enough to be seen. Far away nobody looks at 18 cells for nothing.
vec4 cells_(vec2 p,float size,float px){return size>1.7*px?cracked(p):vec4(.3,.5,.5,.5);}
// Cushions: every point belongs to the nearest middle. x and y: which way that middle lies behind us, from -1 to 1, z: a number of the cushion, w: how far it is to the next cushion, 0 in the gap between two.
vec4 cushion(vec2 p,float size,float px){
  if(size<1.7*px)return vec4(0.,0.,.5,.4);vec2 i=floor(p),f=p-i,way_=vec2(0.);float a=9.,b=9.,z=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec4 h=dots(i+o+11.);vec2 r=f-o-h.xy*.8-.1;float e=dot(r,r)*(.75+.5*h.w);if(e<a){b=a;a=e;way_=r;z=h.z;}else if(e<b)b=e;}
  return vec4(way_,z,sqrt(b)-sqrt(a));
}
float round_(vec4 c){return min(c.x,(.70-c.w)*.8);}                                     // the same edge for something round, such as a pebble or a cushion: its corners are cut off
float seen(float size,float px){return smoothstep(1.6,4.5,size/px);}                    // how well can one see something of this size?
float over(float x,float edge,float e){return smoothstep(edge-e,edge+e,x);}                  // a step from 0 to 1, as sharp as a pixel allows
float inked(float d,float px){return 1.-smoothstep(.35,1.15,d/px);}                      // a line of about one pixel and a half to each side. d: how far away it is, in meters
float stroke(float d,float wide,float px){return 1.-smoothstep(.8*wide-.4*px,.8*wide+.8*px,d);}   // a line that is so many meters wide, with a sharp edge near the eye

struct Soil{vec3 tint,light,shade;float way;};
void soil_(Soil s,vec2 g,float px,float close,float slope,inout vec3 base,inout vec3 dark,inout vec3 n,inout float coat){
  float k=fbm(g*.9),m=noise(g*.31+7.);base=s.tint;dark=s.shade;
  if(s.way<.5){                                             // turf: patches, pale tufts, dark dashes, and blades near the eye
    base=mix(s.tint,mix(s.tint,s.shade,.42),.55*step(.52,k));float t=noise(g*3.1+5.),v=seen(.3,px);
    base=mix(base,mix(base,s.light,.55),.45*step(.70,t)*v);base=mix(base,s.shade,.40*step(.83,noise(g*vec2(7.,13.)))*seen(.12,px));
    if(px<.031){vec4 b=strewn(g,.34,.62,vec2(.40,.46),1.);if(b.w>0.){float x=b.x*(1.6+.6*b.y),j=floor(x+1.5),e=abs(x+1.-j)-.30*(1.-(b.y*.5+.5));if(j>=0.&&j<=2.&&e<0.){base=mix(base,b.z>.55?s.light:s.shade,.55*seen(.05,px));}}}
  }else if(s.way<1.5){                                      // moss: cushions with a ragged rim, each lit from above, full of dots, and small stalks near the eye
    vec4 a=cushion(g*1.25+.30*vec2(noise(g*2.),noise(g*2.+9.))+1.1*vec2(noise(g*.38),noise(g*.38+9.)),.8,px),b=cushion(g*4.6,.22,px);float v=seen(.8,px)*(1.-.6*smoothstep(.03,.12,px)),w=seen(.22,px),rag=.10*(noise(g*16.)-.5)*seen(.07,px)+.06*(noise(g*43.)-.5)*seen(.03,px),gap=a.w+rag,e_=.7*px;
    base=mix(s.tint,s.light,.18*a.z+.22*step(.62,k));base=mix(base,s.light,.24*over(gap+.2*a.z,.42,e_)*v+.12*step(.30,b.w)*w);base=mix(base,s.shade,(.68-.34*over(gap,.13,e_)-.34*over(gap,.05,e_))*v+.16*step(b.w+rag,.07)*w);
    vec4 d=strewn(g,.075,.75,vec2(.24,.24),3.);if(d.w>0.&&dot(d.xy,d.xy)<1.)base=mix(base,d.z>.5?s.light:s.shade,.42*seen(.036,px));n=normalize(n+vec3(a.x,0.,a.y)*.75*v+vec3(b.x,0.,b.y)*.22*w);
    if(px<.012){d=strewn(g+2.,.30,.40,vec2(.05,.34),14.);if(d.w>0.){float e=length(vec2(d.x,(d.y-.72)*4.))-1.;if(e<0.||abs(d.x)<.30&&d.y<.72)base=mix(base,e<0.?mix(s.light,c_stain,.6):s.shade,.8*seen(.015,px));}}
  }else if(s.way<2.5){                                      // litter: leaves of two sizes that lie over each other
    base=mix(s.tint,s.shade,.35*step(.55,k));float v=seen(.12,px);vec3 leaf=mix(s.light,c_stain,.55);base=mix(base,leaf,(1.-v)*(.10+.55*over(noise(g*vec2(1.5,1.9)+3.)+.5*(m-.5),.54,.02+.4*px)*seen(.9,px)));          // from afar, one sees no leaves but where many of them lie
    if(v>0.)for(int i=0;i<2;i++){vec4 b=strewn(g+float(i)*3.7,i==0?.17:.26,.30+.55*smoothstep(.30,.62,m),vec2(.30,.62),2.+float(i));float w=.92*(1.-b.y*b.y)*(1.-.35*b.y);if(b.w>0.&&abs(b.x)<w){vec3 c=b.z<.34?s.light:b.z<.62?c_stain:b.z<.84?mix(s.light,c_flower,.45):mix(s.tint,s.light,.5);
      float cell=i==0?.17:.26,e=(w-abs(b.x))*cell*.30;c=mix(c,s.shade,.65*max(inked(e,px*.8),.7*inked(abs(b.x)*cell*.30,px*.45)));base=mix(base,c,v);dark=mix(dark,c*.45,v);n=normalize(n+vec3(b.x,0.,b.z-.5)*.35*v);}}
    float twig=abs(noise(g*vec2(1.9,.7)+40.)-.5);base=mix(base,s.shade,.7*inked(twig*.35,px*.7)*step(.62,noise(g*.8+12.))*seen(.06,px));
  }else if(s.way<3.5){                                      // sand: ripples across the wind, which comes from the west, and pebbles
    float d=dot(g,vec2(.97,.24))+.55*fbm(g*.35)+.16*noise(g*1.7),v=seen(.16,px),r=fract(d*3.1),long_=noise(vec2(d*.55,dot(g,vec2(-.24,.97))*.06));
    base=mix(s.tint,s.light,.30+.30*step(.50,k)*(1.-.5*close)+.22*long_);float face=smoothstep(.0,.62,r)*(1.-smoothstep(.62,.80,r)),strong=v*(1.-smoothstep(.25,.6,slope))*smoothstep(.22,.55,noise(g*.23+3.));
    base=mix(base,mix(s.tint,s.shade,.45),.55*strong*smoothstep(.60,.72,r)*(1.-smoothstep(.86,1.,r)));base=mix(base,s.light,.35*strong*face);n=normalize(n+vec3(.97,0.,.24)*(.5-face)*.42*strong);
    if(px<.07){vec4 b=strewn(g,.62,.24,vec2(.11,.08),4.);if(b.w>0.&&dot(b.xy,b.xy)<1.){float e=1.-length(b.xy),u=seen(.11,px);base=mix(base,mix(mix(s.shade,s.light,.35+.5*b.z),c_ink,.6*inked(e*.05,px*.6)),u);n=normalize(n+vec3(b.x,0.,b.y)*.8*u);}}
  }else if(s.way<4.5){                                      // mud: smooth, dark, with puddles that hold the sky
    float p=fbm(g*.55+4.)+.10*(k-.5)+.03*(noise(g*6.)-.5),e_=.006+.5*px,pool=smoothstep(.57-e_,.57+e_,p),rim=smoothstep(.515-e_,.515+e_,p)*(1.-pool);base=mix(s.tint,s.shade,.30*step(.5,k)+.35*rim);base=mix(base,s.light,.14*step(.75,noise(g*vec2(2.1,6.))));coat=max(coat,pool*.9+.35*rim);
    if(px<.045){vec4 b=strewn(g,.5,.3,vec2(.09,.09),5.);if(b.w>0.){float e=abs(length(b.xy)-.7);base=mix(base,s.shade,min(1.,.8*step(length(b.xy),.7)+.5*inked(e*.045,px))*seen(.07,px));}}
  }else if(s.way<5.5){                                      // dried mud: plates with cracks between them, and each has bent a little
    vec4 a=cells_(g*1.25+.3*vec2(noise(g*1.1),noise(g*1.1+5.)),.5,px),b=cells_(g*4.1,.2,px);float v=seen(.5,px);base=mix(s.tint,s.light,.18+.42*a.y);base=mix(base,s.shade,.18*step(.6,k));
    base=mix(base,s.shade,.92*max(stroke(a.x*.8,.022,px),.0)*v+.10*(1.-v));base=mix(base,s.shade,.45*inked(b.x*.24,px*.8)*step(.45,a.z)*seen(.2,px));base=mix(base,s.light,.4*smoothstep(.10,.03,a.x)*v);n=normalize(n+(vec3(a.y-.5,0.,a.z-.5)*.45-vec3(0.))*v);
  }else if(s.way<6.5){                                      // shell: lines of growth around the middle of the world, some of them deep
    float d=length(g)+.8*fbm(g*.16)+1.6*noise(g*.05),r=fract(d*1.7),fine=fract(d*8.5),v=seen(.5,px);base=mix(s.tint,s.light,.35*step(.5,k));base=mix(base,s.shade,.34*noise(vec2(d*.8,3.))+.5*smoothstep(.72,1.,r)*v);base=mix(base,s.shade,.30*inked(abs(fine-.5)*.11,px*.6)*seen(.11,px));
    base=mix(base,c_mint,.22*smoothstep(.6,.75,noise(g*.45+20.)));
  }else if(s.way<7.5){                                      // basins: shallow, one beside the other, with pale rims, and water in most of them
    vec4 a=cushion(g*.58+.42*vec2(noise(g*.8),noise(g*.8+9.)),1.6,px),b=cells_(g*2.3+7.,.3,px);float v=seen(1.2,px),gap=a.w+.05*(noise(g*5.)-.5)+.03*(noise(g*17.)-.5)*seen(.06,px),full=step(.40,a.z),in_=smoothstep(.17-px*.6,.17+px*.6,gap);base=mix(s.tint,s.light,.30*fract(a.z*5.)+.15*step(.5,k));
    base=mix(base,s.shade,.5*inked(b.x*.42,px*.7)*step(.45,b.y)*seen(.3,px)*(1.-full));base=mix(base,s.shade,.36*(1.-in_)*v);base=mix(base,mix(mix(c_mint,s.light,.25),c_water,.18+.26*step(.33,gap)),.88*full*in_*v);base=mix(base,s.light,.75*inked(abs(gap-.20)*1.2,px*.9)*full*v);coat=max(coat,full*in_*v*.55);
    float rim=1.-smoothstep(.10-px*.6,.10+px*.6,gap);base=mix(base,s.light,.90*rim*mix(.45,1.,v));base=mix(base,s.shade*.8,.7*inked(abs(gap-.10)*1.2,px*.8)*step(.35,noise(g*1.9+3.))*v);n=normalize(n+vec3(a.x,0.,a.y)*(rim*.7-.5*(1.-in_))*v);
  }else if(s.way<8.5){                                      // plates of rust that have sunk into the grass
    base=mix(s.tint,mix(s.tint,s.shade,.45),.6*step(.5,k));base=mix(base,mix(base,c_mint,.5),.4*step(.70,noise(g*3.1+5.))*seen(.3,px));
    vec4 b=strewn(g,2.7,.55,vec2(.34,.26),6.);if(b.w>0.){float ragged=.86+.20*noise(g*3.3)-.05,e=ragged-max(abs(b.x),abs(b.y)),eat=fbm(g*1.6+b.z*9.);if(e>0.&&eat<.62){vec3 r=mix(s.light,c_red,.25*step(.5,k));r=mix(r,c_slate,.55*step(.60,eat+.2*b.z-.1));r=mix(r,s.shade,.8*max(inked(e*.8,px),inked(abs(fract(b.x*1.5+.5)-.5)*.6,px*.7)));vec2 q=abs(abs(b.xy)-vec2(.62,.62));r=mix(r,s.shade,.8*step(length(q*vec2(.9,.7)),.045));base=r;dark=mix(s.shade,c_bark,.5);n=normalize(n+vec3(b.z-.5,0.,b.w-.5)*.25);}}
  }else if(s.way<9.5){                                      // heath: round cushions, some in flower
    vec4 a=cushion(g*.95+.22*vec2(noise(g*2.6),noise(g*2.6+4.))+1.2*vec2(noise(g*.33),noise(g*.33+4.)),1.,px);float v=seen(1.,px)*(1.-.6*smoothstep(.03,.14,px)),rag=.12*(noise(g*13.)-.5)*seen(.08,px)+.07*(noise(g*37.)-.5)*seen(.03,px),gap=a.w+rag,e_=.6*px,bloom_=step(.56,a.z);base=mix(s.tint,mix(s.tint,s.shade,.5),fract(a.z*7.)*.7);base=mix(base,mix(s.light,s.tint,.45),bloom_*.55*step(.10,gap));
    base=mix(base,s.shade,(.72-.36*over(gap,.16,e_)-.36*over(gap,.06,e_))*v);vec4 d=strewn(g,.10,.7,vec2(.27,.27),15.);if(d.w>0.&&dot(d.xy,d.xy)<1.&&gap>.12)base=mix(base,bloom_>.5&&d.z>.35?mix(s.light,c_foam,.35*d.z):s.shade,.62*seen(.05,px));else base=mix(base,mix(s.light,c_foam,.3),.22*bloom_*(1.-seen(.05,px)));
    n=normalize(n+vec3(a.x,0.,a.y)*.85*v);
  }else if(s.way<10.5){                                     // bare rock: large cracks, small ones, and spots of lichen
    vec4 a=cells_(g*.42+.25*vec2(fbm(g*.5),fbm(g*.5+9.)),1.,px),b=cells_(g*1.7,.3,px);float v=seen(1.,px);base=mix(s.tint,s.light,.30*a.y);base=mix(base,s.shade,.24*step(.55,k)+.16*a.z);base=mix(base,s.shade,.85*stroke(a.x*2.2,.012,px)*v);base=mix(base,s.shade,.5*inked(b.x*.6,px*.8)*step(.55,b.y)*seen(.3,px));
    float l=noise(g*2.3+31.);base=mix(base,mix(c_moss,s.light,.4),.55*smoothstep(.66,.70,l)*step(.4,m));n=normalize(n+vec3(a.y-.5,0.,a.z-.5)*.22);
  }else{                                                    // gravel: round stones, large and small
    vec4 a=cells_(g*4.2,.22,px),b=cells_(g*9.,.1,px);float v=seen(.22,px),w=seen(.1,px);base=mix(s.tint,s.light,.55*a.y*v+.25*(1.-v));base=mix(base,s.shade,.35*step(.6,a.z)*v+.12*(1.-v));base=mix(base,mix(s.light,base,.4),.5*smoothstep(.16,.32,round_(a))*v);base=mix(base,s.shade,.35*(1.-smoothstep(.0,.12,round_(b)))*w*step(.6,k));base=mix(base,mix(s.shade,b.y>.5?s.tint:s.shade,.35*step(.1,round_(b))),.88*(1.-smoothstep(.02,.07,round_(a)))*v);n=normalize(n+vec3(a.y-.5,0.,a.z-.5)*.5*v);
  }
  dark=mix(dark,base*.46,.6);                               // whatever is drawn shows in the shade as well
}
struct Rock{vec3 tint,light,shade,stain;float way;};
void rock_(Rock s,vec3 p,float px,inout vec3 base,inout vec3 dark,inout vec3 n){
  vec2 side=normalize(vec2(-n.z,n.x)+1e-4);float x=.83*(abs(n.x-n.z)>abs(n.x+n.z)?p.x+p.z:p.x-p.z),y=p.y;dark=s.shade;          // how far along the wall: of two directions, the one that runs more along it
  if(s.way<.5){                                             // beds: thick and thin ones, cut into long slabs. A bed has one color, and many of its joints do not show, or a cliff would look like a wall that somebody has built. Each upper edge catches the light, and below it lies a shadow
    float t=y*.62+1.3*fbm(p.xz*.09)+.16*noise(vec2(x*.8,y*.6)),b=floor(t),f=t-b,high_=1.6;vec4 h=dots(vec2(b,7.));if(h.x>.45){float m=.34+.32*h.y;if(f<m){f/=m;high_*=m;}else{f=(f-m)/(1.-m);high_*=1.-m;b+=100.;}h=dots(vec2(b,7.));}
    float wide_=(1.6+4.6*h.x*h.x)*(high_>.9?1.6:1.),cut=x/wide_+h.y*9.+.24*noise(vec2(y*1.7,b))+(f-.5)*(h.w-.5)*1.1*high_/wide_,j=floor(cut),e=min(cut-j,1.-cut+j)*wide_;vec4 q=dots(vec2(j,b+31.));float up=(1.-f)*high_,low_=f*high_,grit=noise(vec2(x*2.7,y*8.));
    base=mix(s.tint,s.light,.55*h.z*(.7+.3*q.x));base=mix(base,s.shade,.34*h.y*h.y+.10*q.y*q.y+.22*step(.63,grit));base=mix(base,s.stain,.55*step(.78,h.w)+.12*step(.8,q.z));
    base=mix(base,s.light,.70*smoothstep(.17,.09,up)*seen(.21,px));base=mix(base,s.shade,.80*smoothstep(.16,.03,low_));
    base=mix(base,s.shade*.6,.95*max(stroke(low_,.012,px*.8),stroke(e,.010,px*.7)*step(.46,q.w)*step(.04,up)));vec4 crack=cells_(vec2(x,y)*.8+q.xy*3.,.5,px);base=mix(base,s.shade*.7,.7*inked(crack.x*1.2,px*.7)*step(.55,crack.y)*seen(.5,px));
    float run=smoothstep(.55,.74,noise(vec2(x*2.2,y*.16+5.)));base=mix(base,mix(s.shade,s.stain,.35),.42*run);n=normalize(n+vec3(side.x,0.,side.y)*(q.x-.5)*.55+vec3(0.,.55*smoothstep(.22,.05,up)-.45*smoothstep(.16,.04,low_),0.));
  }else if(s.way<1.5){                                      // pillars: upright prisms. Their pattern lies on the map, and a wall is a cut through it, so they stand straight wherever the wall runs, and show their tops where it is flat
    vec2 q=p.xz*1.15+.05*vec2(noise(vec2(y*.6,1.)),noise(vec2(y*.6,5.)));vec4 a=cells_(q,.9,px);float e=a.x*px/clamp(fwidth(a.x),px*.25,px*2.),v=seen(.9,px),joint=y*(.32+.35*a.y)+a.z*7.,j=fract(joint),lies=smoothstep(.55,.75,n.y);vec2 out_=(a.yz-.5)*2.;
    base=mix(s.tint,s.light,.62*a.y*a.y);base=mix(base,s.shade,.42*step(.55,a.z)*a.z);base=mix(base,s.shade,.30*smoothstep(.16,.02,a.x)*v);base=mix(base,s.light,.35*smoothstep(.10,.03,min(j,1.-j)*2.2)*(1.-lies)*step(.35,a.y)*v);
    base=mix(base,s.shade*.62,.92*max(stroke(e,.012,px)*v,stroke(min(j,1.-j)*2.4,.006,px*.8)*step(.30,a.z)*(1.-lies)*v));base=mix(base,s.stain,.42*step(.66,noise(vec2(x*1.3,y*.5)))*step(.35,a.y));n=normalize(n+vec3(out_.x,0.,out_.y)*.42*v);
  }else if(s.way<2.5){                                      // shell
    float d=y*1.1+.5*noise(vec2(x*.12,2.)),r=fract(d),v=seen(.5,px);base=mix(s.tint,s.light,.4*step(.5,noise(vec2(x*.3,y*.9))));base=mix(base,s.shade,.55*smoothstep(.7,1.,r)*v);base=mix(base,s.shade,.35*inked(abs(fract(d*5.)-.5)*.18,px*.6)*seen(.18,px));base=mix(base,s.stain,.35*smoothstep(.62,.75,noise(vec2(x*1.4,y*.16))));n=normalize(n+vec3(0.,(r-.5)*.5,0.));
  }else{                                                    // earth: thin layers, stones that stick in it, and roots that hang down, thick ones and hairs
    float t=y*1.15+.55*noise(vec2(x*.35,2.))+.16*noise(vec2(x*1.9,y)),b=floor(t),f=t-b;vec4 h=dots(vec2(b,19.));base=mix(s.tint,s.shade,.10+.34*h.y);base=mix(base,s.light,.24*step(.6,h.z));base=mix(base,s.shade,.30*step(.60,noise(vec2(x*1.6,y*5.)))*step(.4,h.x));base=mix(base,s.shade,.55*stroke(min(f,1.-f)*.87,.004,px*.7)*step(.35,noise(vec2(x*.9,b))));
    vec4 a=cells_(vec2(x*1.7,y*2.3)+h.xy,.5,px);float r=round_(a)*.45,v=seen(.4,px);if(a.y>.70){base=mix(base,s.shade,.55*step(-.045,r)*step(r,.02)*v);if(r>.0){base=mix(mix(s.light,s.tint,.25+.5*a.z),s.shade,.30*step(.55,noise(vec2(x*6.,y*6.))));base=mix(base,s.shade*.6,.9*stroke(r,.005,px*.8)*v);n=normalize(n+vec3(side.x*(a.z-.5),.5,side.y*(a.z-.5))*.5);}}
    for(int k=0;k<3;k++){bool hair=k==2;float wide=hair?.42:1.15,sx=x/wide+(hair?.0:.5*float(k)),i=floor(sx);vec4 q=dots(vec2(i,41.+float(k)));if(q.w>(hair?.6:.50)||hair&&px>.02)continue;float bend_=(noise(vec2(y*(hair?1.7:.8)+q.x*40.,i))-.5)*(hair?.5:.62)+(noise(vec2(y*3.1+q.z*9.,i+7.))-.5)*.12,
      thick=(hair?.010:.030+.055*q.y)*smoothstep(.30,.55,noise(vec2(y*.35+q.z*17.,i+3.))),d=abs(sx-i-.5-(q.x-.5)*.3-bend_)*wide*.85;if(thick<.006)continue;if(d<thick+px*1.2){base=mix(base,hair?mix(s.shade,s.tint,.25):mix(mix(s.shade,s.tint,.22),mix(s.light,s.tint,.5),.50*step(d,thick*.5)),(1.-smoothstep(thick,thick+px,d))*(.45+.55*seen(thick*2.4,px)));base=mix(base,s.shade*.6,.80*inked(abs(d-thick),px*.8)*seen(thick*2.4,px));}else if(!hair)base=mix(base,s.shade,.42*step(d,thick*1.9+.02)*step(0.,sx-i-.5-(q.x-.5)*.3-bend_));}
    base=mix(base,s.stain,.5*smoothstep(.45,.75,n.y)*step(.45,noise(vec2(x,y)*2.)));
  }
  dark=mix(s.shade,base*.50,.62);
  float ledge=smoothstep(.50,.72,n.y);base=mix(base,mix(s.stain,c_moss,.55),.65*ledge*step(.42,noise(p.xz*1.3+3.)));
}
`
// #endregion

// #region pruned
// Only the drawings that a place needs go into its program. A long program takes the card seconds to compile, and nobody walks over sand in a world of concrete.
// text: DRAWN or BUILT_ON, needs: { soils, rocks }, two sets with the numbers of drawings (way). What is not needed becomes an empty pair of braces.
const pruned = (text, head, first, last, keep) => {
  let at = text.indexOf(head); if (at < 0) return text; const body = i => { let n = 0, k = i; do { if (text[k] === '{') n++; else if (text[k] === '}') n--; k++ } while (n); return k }
  for (let w = first; w <= last; w++) { const sign = w < last ? `if(s.way<${w || ''}.5){` : '}else{', i = text.indexOf(sign, at), from = i + sign.length - 1, to = body(from); if (keep.has(w)) at = to - 1; else { text = text.slice(0, from) + '{}' + text.slice(to); at = from + 1 } } return text
}
export const drawnFor = ({ soils, rocks }, built) => pruned(pruned(DRAWN, 'void soil_(', 0, 11, soils), 'void rock_(', 0, 3, rocks) + (built ? pruned(BUILT_ON, 'void nearby_(', 12, 22, soils) : '')
// #endregion

// #region built
// The same for a floor that has been built. These drawings need what the look brings along (gloom.js): lines as sharp as a pixel, the walls of the hall, numbers and the pulse. soilGlow: how much light the ground itself gives off, and soilTint: in which color.
export const BUILT_ON = `
float soilGlow=0.;vec3 soilTint=vec3(0.);
void shines(vec3 tint,float g){if(g>soilGlow){soilGlow=g;soilTint=tint;}}
// Bars of steel, and what lies below them. into: how far to the side one looks for every meter down. In the depth run pipes, and here and there something lives.
vec3 grate_(vec2 g,float px,vec2 into,vec3 tint,vec3 life,float luck,float wide){
  vec2 u=abs(fract(g/vec2(wide,.34))-.5)*vec2(wide,.34);float see=seen(wide,px),on=max(step(u.x,.0085),step(u.y,.008)),deep_=smoothstep(3.5,.6,length(into)),mean=.38+.16*noise(g*.6);if(see<.02)return tint*mean;
  vec2 a=g+into*1.3,b=vec2(a.x/.92,a.y);float j=floor(b.x),r=abs(fract(b.x)-.5)*2.,round_=sqrt(max(0.,1.-r*r*1.7));vec4 h=dots(vec2(j,3.));float pipe=h.x>.45?(.06+.24*round_)*(1.-.5*step(abs(fract(a.y*.31+h.y)-.5),.025)):.02;vec2 q=g+into*.35;pipe=mix(pipe,.30,.8*step(abs(fract(q.y/2.4)-.5)*2.4,.05));
  vec2 c=floor(a/3.7),f=(fract(a/3.7)-.5)*3.7;vec4 w=dots(c+luck*31.);float lit=w.w<.20?exp(-dot(f-(w.xy-.5)*1.6,f-(w.xy-.5)*1.6)*2.6):0.;
  vec3 below=tint*pipe*deep_+life*.5*lit;if(lit*deep_>.06&&on<.5)shines(life,.85*lit*see*deep_);return mix(tint*mean,on>.5?tint*(1.05+.25*step(.007,u.x)):below,see);
}
// Lines that somebody has painted on a floor, and that thousands have walked over: stripes along both directions of the hall, a row of slanted bars, an arrow, a number.
float painted_(vec2 g,float px,vec2 v){
  float on=0.,see=seen(.14,px);vec2 a=abs(fract(g/vec2(26.,38.))-.5)*vec2(26.,38.);on=max(on,step(abs(a.x-12.2),.07));on=max(on,step(abs(a.y-18.1),.07)*step(a.x,9.));
  vec2 c=floor(g/13.),f=g-(c+.5)*13.;vec4 h=dots(c+21.);if(h.x<.16){if(abs(f.x)<4.&&abs(f.y)<.55)on=max(on,step(.5,fract((f.x+f.y)*.9)));}
  else if(h.x<.30){vec2 q=h.y>.5?f.yx:f;float s=h.z>.5?1.:-1.;q.y*=s;on=max(on,step(abs(q.x),.13)*step(abs(q.y+.5),1.1)+step(abs(q.x),.62-(q.y-.5)*.75)*step(.5,q.y)*step(q.y,1.35));}
  else if(h.x<.42)on=max(on,number_(vec2(f.x,-f.y)/1.9,floor(h.y*90.)+floor(h.z*9.)*100.,px/1.9));
  float worn=smoothstep(.36,.56,noise(g*1.7+3.)*.55+noise(g*6.3)*.45);return min(1.,on)*worn*see;
}
void nearby_(Soil s,vec2 g,float px,float slope,float k,inout vec3 base,inout vec3 dark,inout vec3 n,inout float coat){
  vec3 v=normalize(eye-vP);vec2 into=-v.xz/max(v.y,.16);float m=noise(g*.31+7.);
  if(s.way<12.5){                                           // slabs
    vec2 b=vec2(4.,3.),r=g/b;float row=floor(r.y);r.x+=.5*mod(row,2.);vec2 c=floor(r),f=(r-c-.5)*b,e=b*.5-abs(f);vec4 h=dots(c+5.);float edge=min(e.x,e.y),t=(.70+.46*h.x)*(.80+.42*k),seam=stroke(edge,.022,px);
    if(h.y>.62&&h.y<.80){vec2 d=abs(fract(f/vec2(2.,2.)+.5)-.5)*2.;seam=max(seam,.8*stroke(min(d.x,d.y),.012,px));t*=.9+.25*dots(floor(f/2.)+c*7.).y;}          // four small ones in place of a large one
    base=s.tint*t;vec4 torn=cells_(g*.43+.22*vec2(noise(g*1.3),noise(g*1.3+9.)),2.,px);seam=max(seam,.85*step(.62,noise(g*.23+3.))*step(.5,torn.y+.3*noise(g*2.))*inked(torn.x*2.3,px*.8));base*=1.-.30*step(.63,fbm(g*1.3+8.));
    float paint=painted_(g,px,v.xz);base=mix(base,vec3(.82),.85*paint);
    vec2 q=abs(f)-vec2(1.2,.6);if(h.y<.24&&max(q.x,q.y)<.09){float rim=max(q.x,q.y);if(rim<0.){base=grate_(f,px,into,s.tint,s.light,h.z,.062);seam=0.;}seam=max(seam,stroke(abs(rim-.02),.018,px));}
    else if(h.y<.36&&h.y>.24){q=abs(f-vec2(.6,.3))-vec2(.9,.6);float rim=max(q.x,q.y);if(rim<.03){vec2 z=abs(fract(f/.17+.5*vec2(mod(floor(f.y/.17),2.),0.))-.5)*.17;base=s.tint*(.62+.55*seen(.17,px)*step(z.x*2.6+z.y,.045));seam=max(stroke(abs(rim),.014,px),stroke(abs(length(vec2(abs(f.x-.6)-.66,f.y-.3))-.055),.012,px));}}
    else if(h.y<.44&&h.y>.36){float z=length(f-vec2(-.9,.3)),y=z-.42;if(y<.05){vec2 w=abs(fract((f+9.)/.13)-.5)*.13;base=s.tint*(.70+.35*seen(.13,px)*step(min(w.x,w.y),.02));seam=max(stroke(abs(y),.02,px),stroke(abs(y+.09),.008,px));}}
    float gap=abs(fract(g.y/28.)-.5)*28.;if(gap<.24){float lid=abs(fract(g.x/.055)-.5)*.055;base=mix(s.tint*.4,s.tint*mix(.10,1.1,step(lid,.012)),seen(.055,px));seam=max(seam*step(.2,gap),stroke(abs(gap-.22),.016,px));}          // a drain across the whole quay
    base=mix(base,vec3(.012),seam*.92);scratch_=max(seam,.7*paint);
    float wet_=fbm(g*.27+9.)+.12*(k-.5)-.10*smoothstep(.0,.9,edge),e_=.012+.4*px,pool=smoothstep(.565-e_,.565+e_,wet_);coat=max(coat,pool*.95);base*=1.-.5*pool;n=normalize(n+vec3(h.z-.5,0.,h.w-.5)*.10*(1.-pool));
  }else if(s.way<13.5){                                     // grating: fields between beams
    vec2 b=vec2(3.,1.5),c=floor(g/b),f=g-(c+.5)*b,e=b*.5-abs(f);vec4 h=dots(c+9.);float edge=min(e.x,e.y);if(h.x<.11){vec2 z=abs(fract(f/.17+.5*vec2(mod(floor(f.y/.17),2.),0.))-.5)*.17;base=s.tint*(.55+.5*seen(.17,px)*step(z.x*2.6+z.y,.045))*(.8+.4*k);}else if(h.x<.15)base=vec3(.012);else base=grate_(f,px,into,s.tint*(.8+.4*h.y),s.light,h.z,.062);
    float beam=step(edge,.045);base=mix(base,s.tint*(.75+.3*k),beam);scratch_=.8*stroke(abs(edge-.045),.010,px);base=mix(base,vec3(.01),.9*stroke(abs(edge-.045),.010,px));if(h.y<.18&&h.x>.15)n=normalize(n+vec3(h.z-.5,0.,h.w-.5)*.35);
  }else if(s.way<14.5){                                     // concrete
    vec2 b=vec2(2.5,1.25),c=floor(g/b),f=(fract(g/b)-.5)*b,e=b*.5-abs(f);vec4 h=dots(c+13.);base=s.tint*(.82+.30*h.x)*(.78+.45*k);float seam=.75*stroke(min(e.x,e.y),.010,px);vec2 tie=abs(abs(f)-b*.28);seam=max(seam,.9*step(length(tie),.028)*seen(.06,px));vec4 torn=cells_(g*.31+.25*vec2(noise(g*1.1),noise(g*1.1+9.)),2.6,px);seam=max(seam,.8*step(.60,m)*step(.45,torn.y)*inked(torn.x*3.,px*.8));
    base*=1.-.35*smoothstep(.55,.72,fbm(g*vec2(.35,.9)+4.));base=mix(base,vec3(.02),seam*.8);scratch_=.8*seam;coat=max(coat,.55*smoothstep(.60,.66,fbm(g*.31+2.)));
  }else if(s.way<15.5){                                     // rubble: every piece lies as it fell, so each has a brightness of its own
    vec4 a=cells_(g*.62+.2*vec2(noise(g),noise(g+7.)),1.4,px),b=cells_(g*2.1+3.,.45,px);float v1=seen(1.4,px),v2=seen(.45,px),big=step(.42,a.y);base=s.tint*(.45+.75*mix(b.y,a.y,big));vec2 lean=(big>.5?a.yz:b.yz)-.5;n=normalize(n+vec3(lean.x,0.,lean.y)*1.35*mix(v2,v1,big));
    base*=1.-.92*max(big*stroke(a.x*1.5,.035,px)*v1,(1.-big)*stroke(b.x*.45,.018,px)*v2);if(big<.5)base*=.55+.45*smoothstep(.0,.12,b.x);
    vec4 iron=strewn(g,1.9,.55,vec2(.46,.012),23.);if(iron.w>0.&&px<.05){iron.y+=9.*iron.x*iron.x*(iron.z-.5);}if(iron.w>0.&&abs(iron.y)<1.)base=mix(base,s.tint*(iron.y>.2?1.3:.12),seen(.05,px)*.9);
  }else if(s.way<16.5){                                     // oxide: ripples, and where the field is strong the dust stands up in spikes
    vec2 way=-normalize(g+vec2(1e-3)),turn_=vec2(noise(g*.045+5.)-.5,noise(g*.045+45.)-.5)*1.9;way=normalize(way+turn_);float along_=dot(g,way),across_=dot(g,vec2(-way.y,way.x)),strong=smoothstep(.42,.62,noise(g*.085+11.));
    float r=fract((across_+.35*fbm(g*.5))*2.3),v1=seen(.40,px)*(1.-strong*.7);base=s.tint*(.72+.35*k);base*=1.-.42*v1*smoothstep(.55,.95,r);base+=s.light*.16*v1*smoothstep(.25,.0,r);n=normalize(n+vec3(-way.y,0.,way.x)*(r-.5)*.6*v1);
    if(strong>.02&&px<.12){vec2 q=vec2(across_/.10,along_/.24);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 c=floor(q),f=vec2(fract(q.x)-.5,fract(q.y));vec4 h=dots(c+17.);float tall=(.55+.45*h.x)*strong,wide_=.25*(1.-f.y/max(tall,.05)),d=wide_-abs(f.x+(h.y-.5)*.3*f.y);float in_=step(0.,d)*step(f.y,tall)*step(h.z,.35+.65*strong),v2=seen(.10,px);
      base=mix(base,s.shade*.35,.6*strong*v2);base=mix(base,s.tint*(f.x>0.?.10:1.25)*(.6+.5*f.y),in_*v2);if(in_>.5)n=normalize(mix(n,vec3(way.y*sign(f.x),1.2,-way.x*sign(f.x)),.45*v2));}
  }else if(s.way<17.5){                                     // lint: flakes, and ends of wire over them
    base=s.tint*(.42+.35*k);dark=s.shade;for(int i=0;i<2;i++){vec4 b=strewn(g+float(i)*3.7,i==0?.24:.38,.62,vec2(.55,.42),2.+float(i));float rag=.75+.35*noise(g*23.+b.z*9.),d=rag-length(b.xy);if(b.w>0.&&d>0.){float cell=i==0?.24:.38,v1=seen(cell*.8,px);base=mix(base,s.tint*(.55+.75*b.z)*(.75+.5*noise(g*41.)),v1);base*=1.-.8*v1*inked(d*cell*.45,px*.8);n=normalize(n+vec3(b.x,0.,b.y)*.55*v1);}}
    for(int i=0;i<2;i++){vec4 w=strewn(g+7.*float(i)+.3,.62,.6,vec2(.48,.30),19.+float(i));float bend_=w.y-(.75*w.x*w.x-.35)*(w.z>.5?1.:-1.);if(w.w>0.&&abs(bend_)<.075&&abs(w.x)<.92)base=mix(base,w.z*7.-floor(w.z*7.)<.3?vec3(.80):s.tint*(bend_>0.?1.35:.15),seen(.05,px));}
  }else if(s.way<18.5){                                     // mat: cushions of black, veins between them, and knots where veins meet
    vec2 q=g*.46+.55*vec2(noise(g*.31),noise(g*.31+9.))+.12*vec2(noise(g*1.7),noise(g*1.7+5.));vec4 a=cells_(q,2.1,px),b=cells_(q*3.4+2.,.62,px);float v1=seen(2.,px),v2=seen(.55,px),knot=smoothstep(.50,.80,a.w),live_=smoothstep(.30,.62,fbm(g*.16+3.)),thick=mix(.012,.055,knot*knot);
    float vein=stroke(a.x*2.1,thick,px),fine=stroke(b.x*.60,.0065,px)*smoothstep(.62,.2,a.x*2.)*step(.35,b.y),run=fract(a.w*1.35-time*.11+a.y),wave=.30+.70*smoothstep(.0,.25,run)*smoothstep(.75,.25,run),breath_=.72+.28*sin(time*.7+a.z*6.28);
    base=s.shade*(.55+.5*k)+vec3(.018)*step(.55,noise(g*19.));n=normalize(n+vec3(a.y-.5,0.,a.z-.5)*.3*v1);base*=1.-.6*smoothstep(.10,.0,b.x)*v2;float far_=(1.-v1)*.16;
    float light_=max(max(vein*wave,.55*fine*wave*v2),.55*knot*smoothstep(.20,.0,a.x)*breath_)*v1+far_*(.6+.4*breath_);light_=max(light_,.10*smoothstep(.34,.0,a.x)*v1)*live_;base+=s.light*.10*live_*smoothstep(.4,.0,a.x);shines(s.light,light_);
  }else if(s.way<19.5){                                     // mire: black water with a skin, mud between, and a line where they meet
    float p=fbm(g*.33+4.)+.14*(k-.5)+.03*(noise(g*5.)-.5),e_=.006+.4*px,pool=smoothstep(.47-e_,.47+e_,p),rim=1.-smoothstep(.0,.012+px*.5,abs(p-.47));base=mix(s.tint*(.35+.4*k),vec3(.006),pool);base=mix(base,s.tint*1.1,.7*rim*step(.4,noise(g*2.1)));coat=max(coat,pool);
    float skin_=noise(g*vec2(1.6,3.)+vec2(time*.02,3.*fbm(g*.5)));base+=vec3(.05)*pool*smoothstep(.66,.70,skin_)*seen(.3,px);n=mix(n,vec3(0.,1.,0.),pool);if(px<.05){vec4 b=strewn(g,.55,.35,vec2(.07,.07),5.);if(b.w>0.&&length(b.xy)<1.)base=mix(base,s.tint*(.15+.9*step(.6,length(b.xy))),seen(.08,px));}
  }
  else if(s.way<20.5){                                      // wetland: nothing but puddles, each of them with a clean edge
    float p=noise(g*.33+4.)*.7+noise(g*.9+1.)*.3,e_=.004+.25*px;wet_=smoothstep(.735-e_,.735+e_,p)*step(slope,.12);base=s.tint;n=mix(n,vec3(0.,1.,0.),wet_);coat=wet_;
  }else if(s.way<21.5){                                     // pebbles: a line around a few of them, near one's feet, and thicker below than above. The bed itself is empty
    base=s.tint;float near_=smoothstep(13.,6.,distance(vP,eye));if(near_>0.&&slope<.35){vec4 b=strewn(g,1.25,.26,vec2(.36,.27),5.);if(b.w>0.){float l=length(b.xy),below=.5+.5*dot(normalize(b.xy+1e-4),normalize(eye.xz-g));marked_=smoothstep(px*1.5+.005*below,px*.4,abs(l-1.)*.45-.0045*below)*near_*step(.12,noise(b.xy*2.3+b.z*9.));}
      b=strewn(g+7.3,.41,.20,vec2(.40,.31),12.);if(b.w>0.)marked_=max(marked_,smoothstep(px*1.4,px*.3,abs(length(b.xy)-1.)*.16-.001)*smoothstep(7.,3.5,distance(vP,eye)));}
  }else if(s.way>22.5){                                     // skin: smooth. Only close to whoever walks there it has goose bumps, and one sees the lower edge of each
    base=s.tint;float near_=smoothstep(4.6,1.6,distance(vP,eye)-1.2);if(near_>0.){vec4 b=strewn(g,.34,.74,vec2(.030,.024),5.);if(b.w>0.){float l=length(b.xy),below=dot(b.xy/max(l,1e-4),normalize(eye.xz-g));marked_=max(marked_,smoothstep(px*1.3+.0026,px*.3,abs(l-1.)*.027)*smoothstep(.15,.75,below)*step(b.z,near_*1.1));}}
  }else{                                                    // tufts: a few blades that grow out of one point. They are drawn as if they stood upright, seen from where one is
    base=s.tint;float away_=distance(g,eye.xz),low_=clamp((eye.y-vP.y)/max(away_,.1),.34,3.);vec2 to_=(g-eye.xz)/max(away_,.1);vec2 c=floor(g/1.7);
    for(int k=0;k<4;k++){vec2 o=c+vec2(k&1,k>>1)-step(fract(g/1.7),vec2(.5));vec4 h=dots(o+31.);if(h.w>.42)continue;vec2 d=g-(o+.25+.5*h.xy)*1.7;float y=dot(d,to_)*low_,x=dot(d,vec2(-to_.y,to_.x)),tall=.10+.22*h.z;if(y<-.01||y>tall*1.1||abs(x)>.3)continue;
      for(int i=0;i<5;i++){float a=(-.5+.25*float(i))+.3*(h.x-.5),l=tall*(.55+.45*fract(h.z*7.3*float(i+1))),v_=y/l,u=x-a*(.35*y+1.1*y*y/l)-.012*(float(i)-2.);marked_=max(marked_,step(v_,1.)*smoothstep(px*1.3+.006*(1.-v_),px*.2,abs(u)));}}marked_*=seen(.16,px);
  }
  if(s.way<17.5||s.way>18.5)dark=base*.5;scratch_*=1.-smoothstep(.02,.09,px);
}
// Far away nothing is left of all these drawings but one tone, so there nobody works them out. Only a living mat, which shines, and mire, which mirrors, can still be seen.
void floor_(Soil s,vec2 g,float px,float slope,inout vec3 base,inout vec3 dark,inout vec3 n,inout float coat){
  float k=fbm(g*.45),f=s.way<17.5?smoothstep(.14,.30,px):0.;vec3 far_=s.tint*(.58+.56*k);if(f<1.)nearby_(s,g,px,slope,k,base,dark,n,coat);
  if(f>0.){base=f<1.?mix(base,far_,f):far_;dark=f<1.?mix(dark,far_*.5,f):far_*.5;coat*=1.-f;}
}
// What most of a block is: rooms, or a blank wall, pipes, slats, and now and then an opening. The large lattices of the hall would be too large here.
float styled_(vec2 q,float id){float h=hash(vec2(floor(q.x/26.)+id,floor(q.y/14.)+7.));return h<.52?0.:h<.70?1.:h<.80?3.:h<.90?4.:2.;}
// The side of a block. Its storeys are those of the hall, so a hill of rooms and a wall far away are the same building.
void side_(Rock s,vec3 p,float px,inout vec3 base,inout vec3 dark,inout vec3 n){
  if(s.way>6.5){base=s.tint*(.85+.3*noise(vec2(p.x+p.z,p.y)*.6));dark=s.shade;return;}          // a bank: nothing
  bool z_=abs(n.x)>abs(n.z);vec3 a=z_?vec3(0.,0.,1.):vec3(1.,0.,0.),d=normalize(p-eye);float dn=max(.06,-dot(d,n)),w_=length(p-eye)*perPixel;vec3 D=vec3(dot(d,a),d.y,dn);vec2 q=vec2(dot(p,a),p.y);
  vec4 w=wall(q,D,3.+7.*region_+(z_?1.:0.),vec2(w_*length(D.xz)/dn,w_*length(D.yz)/dn),s.way<4.5?styled_(q,3.+7.*region_):s.way<5.5?4.:1.);float t=w.x*2.1*(.85+.3*noise(q*.5));base=s.tint*mix(t,.03,.9*w.y);if(w.z>.02)shines(mix(vec3(.75,.86,.92),c_light,w.w),w.z);scratch_=w.y;dark=base*.5;
}
`
// #endregion
