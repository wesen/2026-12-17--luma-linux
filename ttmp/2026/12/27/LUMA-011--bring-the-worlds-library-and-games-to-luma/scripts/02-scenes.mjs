// Run only on a trusted, verified extraction. Demos are JavaScript programs.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [source, side] = process.argv.slice(2)
if (!['local', 'book'].includes(side)) throw Error('Specify the extracted book directory and local or book')
const get = path => import(pathToFileURL(resolve(path)))
const lib = side === 'local' ? 'worlds/lib' : source + '/site/lib'
await get(lib+'/even.js')
const R = await get(lib+'/reverie.js')
const {partAndPlace} = await get(lib+'/judge.js')
const later = side === 'book' && await get(lib+'/later.js')
console.log(side, 'exports',Object.keys(R).length)
for (const name of ['basin-4','garden-3','garden23-1','valley','brook24-1','first25-1','storey26-1','chair28-1','valley28-4']) {
  const script=readFileSync(resolve(source,'src/demos',name+'.js'),'utf8')
  try {
    if (later) await later.fetched(...later.missing(script))
    const all={...R,...later.here}
    let shown
    new Function(...Object.keys(all),'show','{'+script+'\n}')(...Object.values(all),(part,place)=>{shown=partAndPlace(part,place)})
    const s=shown.where.state
    const graph=R.compile(shown.part,{seed:s.seed,ground:s.ground??s.base,habitat:s.habitat,values:{}})
    let n=0
    const hash=createHash('sha256')
    graph.each(c=>{n++;hash.update(JSON.stringify([c.name,Array.from(c.matrix)]))})
    console.log(name,n,hash.digest('hex'))
  } catch(e) { console.log(name,e.name,e.message.split('\n')[0]) }
}
