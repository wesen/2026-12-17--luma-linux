import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const urls=process.argv.slice(2)
// The collection holds a copy of the built page. If that is an old one, this test says something about yesterday.
const copies=await Promise.all(['web/build/world.js','collection/ready/walk/build/world.js'].map(f=>readFile(f,'utf8')))
if(copies[0]!==copies[1]){console.log('The copy in collection/ready is not the page that was built last. First run: cp dist/the-long-waking.html collection/ready/ && cp -R web/build web/cover.jpg web/visit.html collection/ready/walk/');process.exit(1)}
const chapters=JSON.parse(await readFile('web/build/visits/book/chapters.json','utf8'))
const defaults=[
  'ready/index.html',
  ...['book','understorey','ninety-nine'].map(id=>'ready/'+id+'/index.html'),
  'ready/walk/visit.html?mouse=1', 'index.html',
  ...Object.keys(chapters).map(id=>'visit.html?scene='+id),
  'visit.html?product=understorey','visit.html?product=ninety-nine',
  'ready/walk/visit.html?mouse=1&tune=fast', 'visit.html?scene=game28-1&tune=fast',
  'visit.html?product=understorey&tune=fast', 'visit.html?product=ninety-nine&tune=fast'
]
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.webp':'image/webp'}
try {
  for (const path of urls.length?urls:defaults){
    console.log(path)
    const page=await browser.newPage({viewport:{width:960,height:300}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,650))})
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('WebSocket')){errors.push(m.text().slice(0,500));console.log(errors.at(-1))}})
    await page.route('**/*',async r=>{
      if(new URL(r.request().url()).origin!=='http://localhost')return r.abort()
      const file=new URL(r.request().url()).pathname.slice(1)
      if(file==='kept/journal.json')return r.fulfill({json:{version:1,entries:[]}})
      const root=resolve(file.startsWith('ready/')?'collection':'web')
      const local=resolve(root,file)
      if(!local.startsWith(root+'/'))return r.abort()
      try{await r.fulfill({body:await readFile(local),contentType:types[extname(file)]})}catch{console.log('missing',file);await r.fulfill({status:404})}
    })
    try{
      await page.goto('http://localhost/'+path)
      if(path==='ready/index.html'){
        for(const profile of ['base','reuse','fast','base']){
          await page.selectOption('#tune',profile)
          const links=await page.locator('#visits a').evaluateAll(nodes=>nodes.map(a=>a.href))
          assert.equal(links.length,2*(Object.keys(chapters).length+2))
          for(const href of links) assert.deepEqual(new URL(href).searchParams.getAll('tune'),[profile])
        }
        console.log('rendering selection applies to both links for each visit')
      } else if(path.startsWith('ready/')&&!path.startsWith('ready/walk/')) {
        console.log(await page.title())
        if(path.includes('book/'))assert.equal(await page.locator('article.chapter a[href^="../walk/"]').count(),Object.keys(chapters).length)
        await page.waitForSelector('button',{state:'attached'})
      } else {
        await page.waitForFunction(()=>window.worlds?.land.stage.pairReady && worlds.light.now>.1 || document.querySelector('#loading')?.textContent.includes('Error'),null,{timeout:180000})
        const result=await page.evaluate(()=>{
          if(!window.worlds)throw Error(document.querySelector('#loading').textContent)
          const {land,pilot}=worlds, [l,r]=land.stage.pairs[0].sides
          const pixels=({page})=>{
            const data=new Uint8Array(page.width*page.height*4)
            land.stage.constructor.card.readRenderTargetPixels(page,0,0,page.width,page.height,data)
            return data
          }
          const mono=location.search.includes('mouse')
          let left,right
          const borrowed=!!land.stage.pairs[0].borrowed
          if(borrowed){
            // The right texture is stale in this mode. Inspect the displayed halves instead.
            const gl=land.stage.constructor.card.getContext(), v=worlds.view()
            const head=land.stage.held_
            land.stage.present(head,v,true)
            const half=i=>{
              const data=new Uint8Array(v.width*v.height*4)
              gl.readPixels(i*v.width,0,v.width,v.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
              return data
            }
            left=half(0)
            right=half(1)
          } else {
            left=pixels(l)
            right=mono?null:pixels(r)
          }
          return {borrowed,name:land.name,pos:pilot.head().position,separation:mono||borrowed?null:l.eye.position.distanceTo(r.eye.position),
            varied:left.some((x,i)=>i%4!==3&&x!==left[i%4]),
            different:right&&left.some((x,i)=>i%4!==3&&x!==right[i])}
        })
        console.log(result)
        assert.equal(result.borrowed,path.includes('tune=fast')&&!path.includes('mouse'))
        assert.ok(result.pos.every(Number.isFinite)&&result.varied)
        if(!path.includes('mouse')) assert.ok(result.different && (result.borrowed || result.separation>0))
        if (!path.includes('mouse') && /product=(understorey|ninety-nine)/.test(path)) {
          await page.keyboard.press('g')
          await page.waitForFunction(()=>worlds.mode==='map'&&worlds.album.mesh.visible)
          await page.keyboard.press('g')
          await page.waitForFunction(()=>worlds.mode==='walk')
          console.log('map opened and closed')
        }
        if (path.includes('mouse')) {
          await page.locator('#gate button.go').click()
          assert.ok(await page.evaluate(()=>!document.pointerLockElement && getComputedStyle(document.querySelector('canvas')).cursor !== 'none'))
          await page.keyboard.press('p')
          await page.waitForFunction(()=>worlds.mode==='camera')
          await page.keyboard.press('e')
          await page.waitForFunction(()=>worlds.journal.pages[0]?.file)
          await page.keyboard.press('p')
          await page.keyboard.press('j')
          await page.waitForFunction(()=>worlds.mode==='journal')
          await page.keyboard.press('e')
          await page.waitForFunction(()=>worlds.mode==='walk'&&worlds.land.stage.pairReady)
          console.log('photographed and returned through journal')
        }
        if (path.includes('game28-')) {
          await page.evaluate(()=>worlds.enter(worlds.land.name,{x:-.6,z:54.2,turn:0}))
          await page.waitForFunction(()=>worlds.land.stage.graph.find('trace').some(n=>n.self?.taken))
          console.log('picked up a trace')
        }
        await page.keyboard.press('l')
        await page.keyboard.down('w')
        const start=await page.evaluate(()=>[worlds.pilot.body.x,worlds.pilot.body.z])
        await page.waitForFunction(([x,z])=>x!==worlds.pilot.body.x||z!==worlds.pilot.body.z,start)
        await page.keyboard.up('w')
      }
      assert.deepEqual(errors,[])
    } catch(e){console.log(String(e).slice(0,320));process.exitCode=1}
    await page.close()
  }
} finally {await browser.close()}
