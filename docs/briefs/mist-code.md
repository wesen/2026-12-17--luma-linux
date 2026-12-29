<!-- frame: programmer -->
<!-- who: a programmer who has written the water and the fog of a sailing game -->
<!-- chapter: gorge -->
<!-- why: It is twelve minutes past six at the pond of First Light, and thin mist should lie over the water. This one has got the same brief as the other one, and a piece of code as a beginning. -->
# Low mist over still water

**Who you are.** You have written the water and the fog of a sailing game. You know JavaScript, WebGL and shaders well. When you were a child you went fishing before sunrise, so you know exactly what this looks like.

**What is there.** The pond of First Light, between 165 and 215 metres. It lies still, and mirrors the old tree, the rock, and a house on stilts. This mirror is the best thing about the place.

**What I want.** It is twelve minutes past six. Thin mist lies over the water, and the first sun shines into it. Artists ask for it with a word of their own in `compose.js`, as a list along the way such as `[[165, 0], [171, .6], [209, .6], [215, 0]]`. Choose the word. `mist`, `veil` and `breath` are taken.

**What two others have made before you.** The mist of the first one was correct, and nobody could see it. The mist of the second one was like spilled milk: a white sheet with an edge, as large as the pond, and the mirror was gone. Look at `tmp/brief/milk.jpg`. This is what I do *not* want.

**What it should look like:**
1. **It has a height,** from the water up to the hip, and it is thickest at the ankle. One sees through it and over it. Reeds and roots stand in it, and come out of it.
2. **It lies in long, thin bands with gaps.** In the gaps, the mirror is as clear as it is today.
3. **Even at its thickest place,** one still sees half of what is behind it.
4. **It has no edge.** It reaches three to four metres over the shore, and ends between the plants.
5. **It has two colours.** Where the low sun shines through it, it is warm and bright. Everywhere else it has the blue of the shade.
6. **It drifts,** so slowly that one is not sure.

**What the others have learned:**
- What `skyAt()` gives is asked for the place where the *visitor* stands, so it is the same for the whole picture. A mist that stays over a pond has to know where the pond is. `SHAPED` in `valley.js` turns the pools of an artist into lines on the map, and up to eight of them fit into a small uniform array.
- The pen draws its lines after the air. The program `INK` in `stage.js` asks `airAmount()` with a distance and not with a real point, so black lines stay sharp inside of the mist. That gives it away at once.
- The numbers of `look.mjs` cannot see mist. Trust the pictures.

**How I would do it.** Do not ask how much mist there is at the point that one sees. That gives you a painted sheet, and this is what went wrong the last time. Follow the ray from the eye to that point, and only the part of it that runs through the layer. Take six steps there, and ask at each of them how thick the mist is at *this place in the world*. When somebody moves their head, the bands in front then move against the bands behind, and it becomes a volume. This is a beginning. I have not tried it out:

```glsl
// How much low mist lies between the eye and a point, from 0 to 1. The layer reaches from the water up to TOP meters above it.
float lowMist(vec3 p,vec3 eye){
  const float TOP=1.1;vec3 d=p-eye;float high=eye.y-waterY,low=p.y-waterY;
  if(high>TOP&&low>TOP)return 0.;
  float a=high>TOP?(high-TOP)/(high-low):0.,b=low>TOP?(TOP-high)/(low-high):1.,sum=0.;       // where the ray enters the layer, and where it leaves it
  for(int i=0;i<6;i++){
    vec3 q=eye+d*mix(a,b,(float(i)+.5)/6.);
    float up=(q.y-waterY)/TOP,near=overPools(q.xz);                                          // 1 over the water, 0 from four meters beyond the shore on
    float bands=smoothstep(.45,.72,fbm(vec2(q.x*.05+time*.01,q.z*.19-time*.004)+up*.6));     // much longer than wide
    sum+=near*bands*(1.-up)*(1.-up);
  }
  return .5*(1.-exp(-sum/6.*(b-a)*length(d)*.55));                                           // never more than half
}
```

For the two colours: the sun comes from `sunDir`. Look at how `air()` makes the haze brighter towards the sun, and give the mist more of `c_sun` there and more of `shadeHue` everywhere else. For the pen: the point behind a dot of the picture is the eye plus the ray times the depth, so `INK` can ask for the same mist.

**How I will judge it.** By pictures at `172:20:2`, `186:24:-2` and `195:50:-1`, one of them with `--glasses`, next to the pictures of today, and by a strip with `around.mjs` at 186 metres.
