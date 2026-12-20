  const PREFIXES=['Cinder','Lacquer','Ash','Ivory','Hush','Dawn','Pearl','Pale','Vesper','Halo','Echo','Indigo','Nacre','Salt','Ochre','Tide','Crescent','Amber','Dusk','Frost','Rain','Ember','Sand','Silk','Mist','Ghost','Reed','Gilt','Opal','Lantern'];
  const ENDING=['vine','glass','fern','comb','lace','shard','crest','shell','plume','thorn','sail','reed','bark','wing','quill','spine','horn','cup','veil','bell','coil','fin','bloom','sprig'];
  // Resources supply receivers and alter the action of their regulatory circuits.
  const GOODS=[
    {name:'amber nectar',color:'#ffbe5f'},
    {name:'cold light',color:'#98f2d5'},
    {name:'scarlet pollen',color:'#ff7255'},
    {name:'dew pearls',color:'#d4fbff'},
    {name:'warm vapour',color:'#f3afbb'},
    {name:'mineral flakes',color:'#ffeec0'}
  ];
function designColony(terrain,i,j,siteOnly=false){
  const geneKey=tag=>terrain.hash(i,j,tag+Math.imul(i,13)+Math.imul(j,191))^Math.imul(i,0x63d83595)^Math.imul(j,0x8cc3d7d7);
  const pi=Math.PI,address=geneKey(3421)>>>0,cx=i*16+8,cz=j*16+8;
  let draw=random(address),R=(a,b)=>a+(b-a)*draw(),N=(a,b)=>floor(R(a,b+1)),P=a=>a[N(0,a.length-1)],yes=p=>draw()<p;
  let X,Z,low=Infinity;
  for(let trial=0;trial<13;trial++){
    let x=cx+R(-6.12,6.12),z=cz+R(-6.12,6.12),v=terrain.at(x,z);
    let score=abs(v.track-2.12)+max(0,5.06-v.d)*3+max(-v.y,0)*1.6;
    if(score<low){low=score;X=x;Z=z}
  }
  const home=i===0&&j===0;
  if(home){X=terrain.law.realm===0?3.29:4.38;Z=terrain.law.realm===0?5.7:3.73}
  else if(i===-1&&j===0){X=-4.54;Z=4.87}
  else if(i===0&&j===-1){X=3.33;Z=-10.74}
  else if(i===-1&&j===-1){X=-2.4;Z=-6.26}
  else if(yes(.11))return null;
  if(siteOnly)return {X,Z};

  const {strain,flux,branching}=terrain.law,habitat=terrain.at(X,Z),id=habitat.kind,palette=palettes[id];
  const key=(geneKey(3261)^Math.imul(strain,0x9e3779b9))>>>0;
  draw=random(key);
  const n=home?N(3,4):P([2,2,3,3,3,4,4,5]);
  const goods=GOODS;
  const environment={humidity:sat(.54-.18*habitat.y+.27*habitat.w[4]),shade:sat(.35+habitat.w[0]*.35+habitat.w[4]*.56),frequency:R(.31,1.27),gradient:R(0,TAU)};
  const pool=[0,1,2,3,4,5],supply=[];
  for(let a=0;a<n;a++)supply.push(pool.splice(floor(draw()*pool.length),1)[0]);
  // Freely sample receptor sets. Reject economies with vacant receptors or
  // stranded products. There is no sequence of interactions in this graph.
  let needs=[],best=-1;
  for(let trial=0;trial<18;trial++){
     const demand=supply.map((m,k)=>{
        let offers=supply.filter(o=>o!==m),want=[offers.splice(floor(draw()*offers.length),1)[0]];
        while(offers.length&&yes(.31+.12*flux))want.push(offers.splice(floor(draw()*offers.length),1)[0]);
        return want
     });
     const score=supply.filter(m=>demand.some(row=>row.includes(m))).length;
     if(score>best){best=score;needs=demand}
     if(score===n)break
  }
  for(let m of supply)if(!needs.some(a=>a.includes(m)))P(needs.filter((a,k)=>supply[k]!==m)).push(m);
  const species=needs.map((set,k)=>generateBody((geneKey(9563+k*707)^key^Math.imul(k+13,0x45d9f3b))>>>0,k,palette,environment,branching,set,supply[k]));
  const relationships=[];
  for(let p of species)for(let intake of p.needs){
     const donor=species[supply.indexOf(intake)];
     const span=.5+.42*donor.size+.43*p.size+R(.56,1.65);
     relationships.push({from:donor.k,to:p.k,offer:intake,radius:span,rate:R(.32,.75)*flux,
      stiffness:R(.08,.46),turn:R(-1,1),density:R(.16,.81),conductance:R(.69,1.51),affinity:R(.53,1.73),
      dwell:R(.85,1.84)/sqrt(flux),how:donor.rules[donor.nodes[donor.exchangeAt].type].filaments>2?'thread':'spores'})
  }
  const network=relationships.map(r=>String.fromCharCode(65+r.from)+'→'+String.fromCharCode(65+r.to)).join('  ');
  return {address,i,j,X,Z,id,n,network,species,relationships,goods,environment,flux}
}

