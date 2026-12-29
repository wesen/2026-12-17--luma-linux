// Render a still of every scene in the book, for readers without WebGL and for the first moment of loading.
// Prints made of dots do not compress well. A still that gets too large is saved in a smaller size.
import {serve,open} from './shot.mjs';import fs from 'node:fs';import {execSync} from 'node:child_process'
const only=process.argv.slice(2),all=JSON.parse(fs.readFileSync('test/used.json')),list=only.length?only:all
fs.mkdirSync('site/posters',{recursive:true})
const walks=JSON.parse(fs.readFileSync('test/walks.json'))       // for scenes with a walker: where it goes, and for how long, before the picture is taken
const {s,url}=await serve(),b=await open(),p=await b.newPage({viewport:{width:1200,height:750}})
p.on('pageerror',e=>console.log('[error]',e.message.slice(0,300)))
await p.goto(url+'/test/shot.html');await p.waitForFunction('window.ready')
for(const n of list){const f=fs.existsSync(`test/fixed/${n}.js`)?`test/fixed/${n}.js`:`src/demos/${n}.js`
  try{const r=await p.evaluate(([c,w,h,walk])=>shoot(c,w,h,1.7,walk?.orbit??{},walk),[fs.readFileSync(f,'utf8'),1200,750,walks[n]??null]);await p.locator('#c').screenshot({path:`shots/${n}.png`});execSync(`python3 -c "from PIL import Image;import os;i=Image.open('shots/${n}.png').convert('RGB');f='site/posters/${n}.webp';i.save(f,quality=80);os.path.getsize(f)>210000 and i.resize((960,600),Image.LANCZOS).save(f,quality=60)"`);console.log(n,r.copies,'copies',fs.statSync(`site/posters/${n}.webp`).size>>10,'KB')}catch(e){console.log(n,'FAILED',e.message.slice(0,300))}}
await b.close();s.close()
