const palettes = [
  ['Spore Reach','86d2cf fff6d3 fffad8 9dc5b5 77b1a2 437e78 22545a 122e39 101d2a 383249 565068 80ae75 389577 166961 0c444b 96ce92 b8e38b 2c9590 78d7bb e1e4c8 829d8e fff1cd 997369 ffa580 fa6046 b5273d 772644 ffe390 fff4ab'],
  ['Ultraviolet Dune','bb279f ff7146 fff1ab ec8297 b92482 841561 58113f 2d163e 190f28 2b1c36 51254e ffbe65 f8653a d52174 5c1148 ff8f42 ffd88d e43378 ff9148 ffd19a b86675 ffd59b b1376e fff2b9 ff96bc f32181 8e155d ffd677 ffef88'],
  ['Ash Hollow','8499b6 fff9ef ffffee bbc8ce 93aeb3 67808d 384f65 202e44 171b2e 343246 535262 9cb9af 629896 395c6a 243d50 79b5a5 a1d8b8 548691 aacdcc d8dfd9 728193 fff4d6 b09286 ffc092 f56a52 b24451 652e49 f6dc9c ffd593'],
  ['Moss Cathedral','88af73 fff4a4 fffcca b9ce80 8ca867 59834d 315745 152e31 101e25 323536 625148 a1c948 63a448 247255 12473f 9fc744 daeb72 36847a 9ad778 ece5b8 9ba27a ffe9bc 976d46 fff991 f3cb42 c66925 702c24 fff6a1 ffff76'],
  ['Lantern Marsh','15223e 778dab fff3d2 657d9b 415e7d 324066 202f50 111f38 0c1428 242038 35314a 4c8185 2c636f 1b3f5c 122844 519591 7ec8b2 1c4667 458da2 91b5b6 3e5d78 ffd9a1 8a5a53 fff4a6 ff9c47 cd4233 7b2940 ffbe58 ffdf68'],
  ['Glass Tundra','7098bc f1f9ff fffced b9cfdd 8cabc8 6485aa 375985 1c335c 111e40 3d486d 5c7099 d1edeb 86b5c9 5984aa 304972 e0feff cdffff 4d8db6 a7f7f2 f4ffff 8fb2c9 fffaff 7493b9 fcffff 82eff8 388ed1 4753a4 ffb695 b9ffff'],
  ['Coral Sky','ef746b ffd59a fff1cd f7bb95 e98172 b25967 833952 422345 281a37 62364b 994858 f7a56a ec7266 b5435e 743755 ff9874 ffc193 a74565 f58c77 ffe9c7 c08471 fff0c8 a65d67 ffeea9 ff965a ea393f 732747 85eee3 fff599'],
  ['Pollen Noon','f3be5c fff8ca fffdef ebd58e b9b878 8c985d 575f4a 2f382f 22202a 493534 785041 eac45d b8a344 76853d 3c5c45 d9c656 fdec79 60a488 bfd984 f9ebc7 b6a579 ffeec0 a2774b ffd392 ff7c33 db4128 822d36 fff18b fffcba']
].map(([name,s])=>Object.fromEntries([['name',name],...('sky haze sun far cliff range ridge dark ink bark barkHi lawn turf under deep moss mint water foam stone slate wood stain petal flower red wine straw light'.split(' ').map((k,i)=>[k,'#'+s.split(' ')[i]]))]));
const TAU=2*Math.PI, {cos,sin,sqrt,abs,hypot,floor,ceil,min,max,pow}=Math,
  sat=(x,lo=0,hi=1)=>min(hi,max(lo,x)), mix=(a,b,t)=>a+(b-a)*t,
  smooth=t=>(t=sat(t))*t*(3-2*t),
  random=seed=>{let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
  paint=(a,b,f)=>{const c=parseInt(a.slice(1),16),d=parseInt(b.slice(1),16);return '#'+(0x1000000+((mix(c>>16,d>>16,f)|0)<<16)+((mix(c>>8&255,d>>8&255,f)|0)<<8)+(mix(c&255,d&255,f)|0)).toString(16).slice(1)},
  surface=(w,h)=>{const cv=document.createElement('canvas');cv.width=ceil(w);cv.height=ceil(h);return cv},
  pid=m=>typeof m==='string'?palettes.findIndex(c=>slug(c.name)===m):m,
  slug=n=>n.toLowerCase().replaceAll(' ','-');
