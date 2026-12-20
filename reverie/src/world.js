
// Several landscapes share the same continuous watershed generator.
const lands=[
 ['The Silent Choir',0,718,'A damp glade under a fallen arch. Pale stones stand in the ferns.'],
 ['Flowering Tide',0,806,'Walk among unfurling shoots. A wave of flowers follows the rain.'],
 ['The Red Canopy',0,42,'A tree above a silver pool. Follow the steps between the shallows.'],
 ['Orbits of Ochre',1,1926,'Glass needles and broken orbital rings under a striped planet.'],
 ['The Blue Hour',4,977,'Luminous bells, slow currents and a marsh lit by drifting spores.'],
 ['Cathedral Basin',3,294,'Willows, buttresses and fern terraces rising around a ravine.'],
 ['The Inland Reef',6,3654,'A flooded valley of fans, pink coral and suspended gardens.'],
 ['The Bone Road',2,501,'Follow ribs of weathered stone through the ash highlands.'],
 ['Winter Glass',5,3208,'Split ice, pale spires and patches of life among the drifts.'],
 ['A Sea of Gold',7,6122,'Ochre hills filled with immense reeds that lean into the wind.']
].map(([name,kind,seed,description],realm)=>({name,kind,seed,realm,description}));
const baseLaw={realm:0,relief:1,tide:0,branching:.52,flux:1,strain:0};
function landKey(a){return [a.seed,...Object.keys(baseLaw).map(k=>a[k]??baseLaw[k])].join('/')}
function vista(realm=0){
   const [z,tilt,fov,x=0]=[[12.9,.021,43],[13.2,.077,48],[17.5,-.08664,43.45],[15,.124,50],[13.8,.115,49],[13,.173,52],[13.1,.101,53],[15,.123,49],[12.7,.125,53],[13.8,.13,49]][realm];
   return {x,z,y:1.89205,yaw:0,tilt,fov,zoom:1,fly:false}
}
function recipe(realm=0,seed=lands[realm].seed,patch={}){
 const spec={...baseLaw,realm,seed,style:'ink',growth:1,wind:.35,travel:1,tempo:.31,fireflies:500,trip:.35,...vista(realm),...patch};
 spec.mood=slug(palettes[lands[spec.realm].kind].name);
 return spec
}
function invent(seed,fixed=-1){
 const q=random(seed^5439329),realm=fixed<0?floor(q()*lands.length):fixed;
 const scale=(a,b)=>+mix(a,b,q()).toFixed(2);
 return recipe(realm,seed,{growth:scale(.48,1),wind:scale(.18,.88),relief:scale(.38,1.73),
    tide:scale(-.6,1.3),branching:scale(.08,.98),flux:scale(.59,1.8),trip:scale(.18,.78),strain:floor(q()*1e6)})
}

