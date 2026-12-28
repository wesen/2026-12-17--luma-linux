// The wall of the studio: shows the pictures of all artists and of the art director in the browser, as soon as they are there. It only listens on this computer. From worlds/:
//   node studio/wall.mjs [port]          then open http://localhost:8299
// Artists: the sheet of each round, or its single pictures if there is no sheet (../.studio/crew/<name>/persona/pictures, folders included). Art director: ../.studio/pictures/show-*.jpg, with a line of text in show-*.txt, and the pictures of the briefs.
import {createServer} from 'node:http'
import {open, readFile, readdir, stat} from 'node:fs/promises'
import {join, resolve} from 'node:path'
const port = +(process.argv[2] ?? 8299), root = resolve('..'), crew = join(root, '.studio/crew'), own = join(root, '.studio/pictures'), briefs = join(root, 'docs/briefs')
const list = d => readdir(d).catch(() => []), text = f => readFile(f, 'utf8').catch(() => ''), files = new Map(), sizes = new Map(), said = new Map()
/** How large a JPEG or a PNG is. It stands in its first lines. */
async function sizeOf(file, at) {
  const key = file + at; if (sizes.has(key)) return sizes.get(key)
  const f = await open(file), b = Buffer.alloc(65536); await f.read(b, 0, b.length, 0); await f.close(); let i = 2, size = [16, 10]
  if (b.readUInt32BE(0) === 0x89504e47) { size = [b.readUInt32BE(16), b.readUInt32BE(20)]; i = b.length }
  while (i < b.length - 9) { if (b[i] !== 0xff) { i++; continue } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break } i += 2 + b.readUInt16BE(i + 2) }
  sizes.set(key, size); return size
}
async function picture(file) { const {mtimeMs: at, size} = await stat(file); if (size < 2000) return null; const [w, h] = await sizeOf(file, at), id = `${file.slice(root.length + 1)}?${Math.round(at)}`; files.set(id, file); return {url: '/picture/' + encodeURIComponent(id), w, h, at} }
const pictures = async all => (await Promise.all(all.map(f => picture(f).catch(() => null)))).filter(Boolean)
/** The last thing that an artist has said while working. Their record can be long, so only its end is read. */
async function lastWords(dir) {
  const all = (await readdir(dir, {recursive: true}).catch(() => [])).filter(f => f.endsWith('.jsonl')).map(f => join(dir, f)); let newest = null; for (const f of all) { const s = await stat(f); if (!newest || s.mtimeMs > newest.at) newest = {f, at: s.mtimeMs, size: s.size} }
  if (!newest) return ''; if (said.get(dir)?.at === newest.at) return said.get(dir).words
  const h = await open(newest.f), n = Math.min(newest.size, 500000), b = Buffer.alloc(n); await h.read(b, 0, n, newest.size - n); await h.close(); let words = said.get(dir)?.words ?? ''
  for (const line of b.toString('utf8').split('\n').slice(1).reverse()) try { const m = JSON.parse(line).message, t = m?.role === 'assistant' && Array.isArray(m.content) && m.content.filter(c => c.type === 'text').map(c => c.text).join(' ').trim(); if (t) { words = t; break } } catch {}
  words = words.replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').slice(0, 320); said.set(dir, {at: newest.at, words}); return words
}
async function wall() {
  const people = [], items = []
  for (const id of (await list(crew)).sort()) {
    const c = join(crew, id), task = await text(join(c, 'tmp/task.md')); if (!task) continue
    const times = (await text(join(c, 'tmp/times'))).split(/\s+/).filter(Boolean).map(Number), works = times.length % 2 === 1; let spent = 0; for (let i = 0; i < times.length; i += 2) spent += (times[i + 1] ?? Date.now() / 1000) - times[i]
    const title = task.match(/^# (.+)$/m)?.[1] ?? id, twin = people.find(p => p.title === title), rounds = new Map(), dir = join(c, 'persona/pictures')
    // Everybody sorts their pictures in their own way: r3-190.jpg and sheet-r3.jpg, or round3/190.jpg and round3/sheet.png. What has no number belongs together if it was made at the same time.
    const all = (await Promise.all((await readdir(dir, {recursive: true}).catch(() => [])).filter(f => /\.(jpe?g|png)$/i.test(f)).map(async f => ({f, at: (await stat(join(dir, f))).mtimeMs})))).sort((a, b) => a.at - b.at); let loose = null
    for (const {f, at} of all) {
      const n = f.match(/(?:^|\/|-)r(?:ound)?-?(\d+)(?=[-_.\/])/i)?.[1]; if (!n && (!loose || at - loose.last > 90000)) loose = {key: `at ${Math.round(at)}`, last: at}; if (!n) loose.last = at
      const key = n ? +n : loose.key, r = rounds.get(key) ?? {sheet: null, single: []}; if (/(^|\/)sheet/i.test(f)) r.sheet = f; else r.single.push(f); rounds.set(key, r)
    }
    for (const [key, {sheet, single}] of rounds) { const images = await pictures((sheet ? [sheet] : single.sort().slice(0, 9)).map(f => join(dir, f))); if (images.length) items.push({id: `${id}/${key}`, who: id, round: typeof key === 'number' ? key : 0, at: Math.max(...images.map(p => p.at)), images}) }
    people.push({id, title: twin ? `${title} (${id})` : title, works, minutes: Math.round(spent / 60), round: Math.max(0, ...[...rounds.keys()].filter(k => typeof k === 'number')), words: await lastWords(join(c, 'sessions')), notes: (await list(join(c, 'persona'))).filter(f => f.startsWith('notes')).length})
  }
  for (const f of (await list(own)).filter(f => /^show-.*\.jpg$/.test(f))) { const [p] = await pictures([join(own, f)]); if (p) items.push({id: f, who: '', name: (await text(join(own, f.replace('.jpg', '.txt')))).trim() || f.slice(5, -4).replaceAll('-', ' '), at: p.at, images: [p]}) }
  for (const d of await list(briefs)) for (const f of (await list(join(briefs, d))).filter(f => f === 'paint-over.jpg')) { const [p] = await pictures([join(briefs, d, f)]); if (p) items.push({id: d + f, who: '', name: `Paint-over: ${d.replaceAll('-', ' ')}`, at: p.at, images: [p]}) }
  return {people, items: items.sort((a, b) => b.at - a.at)}
}
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>The studio wall</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' fill='%236a6a6a'/><rect x='3' y='3' width='10' height='7' fill='%23f7f4ec'/><rect x='5' y='11' width='6' height='2' fill='%23e8b93a'/></svg>">
<style>
/* A neutral gray wall, as in rooms where films are graded: only there do colors look the way they are. The tapes are the only color, and each belongs to one person. */
:root{--wall:#6a6a6a;--band:#5a5a5a;--ink:#161616;--text:#fff;--paper:#f7f4ec}
*{box-sizing:border-box}
body{margin:0;background:var(--wall);color:var(--text);font:17px/1.45 Cabin,"Noto Sans",system-ui,sans-serif;font-variant-numeric:tabular-nums}
nav{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-start;padding:14px 28px 12px;background:var(--band)}
.who{border:0;background:none;color:inherit;font:inherit;text-align:left;padding:0;cursor:pointer}
.who small{display:block;margin:4px 0 0 12px;font-size:14px}
.tape{display:inline-block;padding:5px 16px 6px;background:var(--tape,var(--paper));color:var(--ink);font-weight:600;clip-path:polygon(0 0,4px 14%,1px 30%,5px 47%,1px 66%,4px 84%,0 100%,100% 100%,calc(100% - 4px) 82%,calc(100% - 1px) 64%,calc(100% - 5px) 49%,calc(100% - 1px) 31%,calc(100% - 4px) 15%,100% 0)}
nav.some .who[aria-pressed=false]{opacity:.5}
:focus-visible{outline:3px solid #fff;outline-offset:3px}
main{padding:28px}
figure{margin:0}
.set{display:grid;gap:6px;grid-template-columns:repeat(var(--n,1),minmax(0,1fr))}
.set button{display:block;border:0;padding:0;background:none;cursor:zoom-in;min-width:0}
img{display:block;width:100%;height:auto;background:var(--band)}
.first{display:flex;flex-direction:column;align-items:center}
.first .set{width:min(100%,calc(78vh * var(--ratio)))}
.first figcaption{width:min(100%,calc(78vh * var(--ratio)))}
figcaption{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;margin-top:12px}
figcaption p{margin:0;flex:1 1 30ch;max-width:78ch}
.first .tape{font-size:21px}
.older{display:flex;flex-wrap:wrap;gap:34px 22px;margin-top:52px}
.older figure{flex:var(--ratio) 1 calc(230px * var(--ratio));max-width:calc(380px * var(--ratio))}
.older .tape{font-size:15px}.older figcaption{font-size:15px;margin-top:9px}
.news{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:3;border:0;padding:10px 22px;font:600 17px Cabin,"Noto Sans",sans-serif;background:var(--paper);color:var(--ink);cursor:pointer}
.empty{max-width:46ch;margin:18vh auto;font-size:21px}
dialog{border:0;padding:0;margin:0;width:100vw;height:100vh;max-width:none;max-height:none;background:var(--wall);overflow:auto}
dialog img{width:100vw;height:100vh;object-fit:contain;background:none;cursor:zoom-in}
dialog.whole img{width:auto;height:auto;max-width:none;object-fit:none;cursor:zoom-out}
@media (prefers-reduced-motion:no-preference){.fresh .tape{animation:stick .38s cubic-bezier(.2,.8,.3,1) both;transform-origin:left}@keyframes stick{from{transform:scaleX(0)}to{transform:none}}}
@media (max-width:640px){nav,main{padding-left:14px;padding-right:14px}.older figure{max-width:none}}
</style>
<nav aria-label="Whose pictures"></nav><main></main><dialog aria-label="One picture, large"><img alt=""></dialog>
<script>
const TAPES=['#e8b93a','#5fa3d9','#e58aa6','#7fbf7b','#f0894d','#a99be0','#58bdb3','#d6d25a','#e0a184','#9fc3e8'],nav=document.querySelector('nav'),main=document.querySelector('main'),box=document.querySelector('dialog'),big=box.querySelector('img')
let data=null,only=null,newest=null,seen='',waiting=null,row=[],at=0
const el=(tag,how={},...kids)=>{const e=Object.assign(document.createElement(tag),how);e.append(...kids);return e},tapeOf=w=>w?TAPES[data.people.findIndex(p=>p.id===w)%TAPES.length]:'#f7f4ec'
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
function figure(item,first){
  const p=data.people.find(p=>p.id===item.who),n=item.images.length,cols=n===1?1:n<5?2:3,r=item.images[0].w/item.images[0].h*cols/Math.ceil(n/cols),f=el('figure',{className:first?'first':''});f.style.setProperty('--ratio',r.toFixed(3))
  const set=el('div',{className:'set'});set.style.setProperty('--n',cols);for(const i of item.images){const k=row.push(i)-1;set.append(el('button',{title:'Show it large',onclick:()=>show(k)},el('img',{src:i.url,width:i.w,height:i.h,alt:(p?p.title+(item.round?', round '+item.round:''):item.name),loading:first?'eager':'lazy'})))}
  const tape=el('span',{className:'tape',textContent:p?p.title:'Art director'});tape.style.setProperty('--tape',tapeOf(item.who))
  f.append(set,el('figcaption',{},tape,el('p',{textContent:p?(item.round?'Round '+item.round+', ':'Pictures without a round, ')+ago(item.at)+(first&&p.works&&p.words?'. '+p.words:''):item.name+', '+ago(item.at)})));return f
}
function render(){
  const items=data.items.filter(i=>only===null||i.who===only),fresh=items[0]&&newest&&items[0].id!==newest;row=[]
  nav.className=only===null?'':'some';nav.replaceChildren(...[...data.people.filter(p=>p.works),...data.people.filter(p=>!p.works)].map(p=>{const t=el('span',{className:'tape',textContent:p.title});t.style.setProperty('--tape',tapeOf(p.id));const b=el('button',{className:'who',onclick:()=>{only=only===p.id?null:p.id;render();scrollTo(0,0)}},t,el('small',{textContent:(p.works?'at work for '+p.minutes+' min':'handed in after '+p.minutes+' min')+(p.round?', round '+p.round:'')}));b.setAttribute('aria-pressed',only===p.id);return b}))
  if(!items.length){main.replaceChildren(el('p',{className:'empty',textContent:only===null?'There is no picture yet. An artist usually shows the first round after five to ten minutes. Leave this page open, and it appears here.':'Nothing to see from this artist yet. Click the tape again to see everybody.'}));return}
  const f=figure(items[0],true);if(fresh)f.classList.add('fresh');main.replaceChildren(f,el('div',{className:'older'},...items.slice(1,80).map(i=>figure(i,false))));newest=items[0].id
}
function show(k){at=k;big.src=row[k].url;box.classList.remove('whole');if(!box.open)box.showModal()}
big.onclick=()=>box.classList.toggle('whole');addEventListener('keydown',e=>{if(!box.open)return;if(e.key==='ArrowRight'&&at<row.length-1)show(at+1);if(e.key==='ArrowLeft'&&at>0)show(at-1)})
function news(n){document.querySelector('.news')?.remove();if(!n){document.title='The studio wall';return}document.title='('+n+') The studio wall';document.body.append(el('button',{className:'news',textContent:n===1?'Show the new picture':'Show '+n+' new pictures',onclick:()=>{news(0);data=waiting??data;waiting=null;render();scrollTo({top:0})}}))}
async function look(){
  try{
    const next=await(await fetch('/wall')).json(),now=next.items.map(i=>i.id+i.at).join()
    if(!data){data=next;seen=now;render()}
    else if(now===seen){if(!waiting&&!box.open&&scrollY<300){const was=nav.innerHTML;data=next;render()}}
    else{const known=new Set(data.items.map(i=>i.id+i.at)),n=next.items.filter(i=>!known.has(i.id+i.at)).length;seen=now;if(box.open||scrollY>300){waiting=next;news(n)}else{waiting=null;data=next;news(0);render();if(document.hidden)document.title='('+n+') The studio wall'}}
  }catch{document.title='The studio wall (not running)'}
  setTimeout(look,3000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!waiting)document.title='The studio wall'});look()
</script></html>`
createServer(async (q, r) => {
  try {
    const url = new URL(q.url, 'http://localhost')
    if (url.pathname === '/') { r.writeHead(200, {'content-type': 'text/html; charset=utf-8'}); return r.end(page) }
    if (url.pathname === '/wall') { r.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'}); return r.end(JSON.stringify(await wall())) }
    const file = files.get(decodeURIComponent(url.pathname.replace('/picture/', ''))); if (!file) { r.writeHead(404); return r.end() }          // only what hangs on the wall
    r.writeHead(200, {'content-type': /\.png$/i.test(file) ? 'image/png' : 'image/jpeg', 'cache-control': 'max-age=86400'}); r.end(await readFile(file))
  } catch (e) { r.writeHead(500); r.end(String(e.message)) }
}).listen(port, '127.0.0.1', () => console.log(`The wall hangs at http://localhost:${port}`))
