import type {WebGLRenderer, Scene} from 'three'
import type {Stopwatch} from '../../reverie/luma/stopwatch.ts'
import type {Job} from './turns.ts'

type Samples = Record<string,number[]>
type Clock = {lap:(name:string)=>string, tally:()=>void, sifted:()=>void}
type Timers = Record<Job|'show'|'dark',Stopwatch>
type Frame = {gap:number, age:number|null, scale:number, jobs:string, missed:number}
type Info = {name:string, stereo:boolean, single:boolean, borrowed:boolean, pinned:boolean, jobs:number, level:number, tracking:string}
const passes:Record<string,string> = {sun:'Shadows',under:'Underwater',mirror:'Reflection',scene:'Scene',glow:'Glow',lines:'Outlines',print:'Print',other:'Other eye work'}
const animations = new Set(['live','rows','skins'])
const sample = (table:Samples,key:string,value:number) => (table[key] ??= []).push(value)
export function percentile(values:number[], fraction:number) {
  if (!values.length) return null
  const sorted = [...values].sort((a,b)=>a-b)
  return sorted[Math.ceil(fraction * sorted.length)-1]
}
const medians = (samples:Samples) => Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,percentile(v,.5)!])) as Record<string,number>
export function missed(gap:number,period:number) {
  return period ? Math.max(0,Math.round(gap/period)-1) : 0
}

export class Dashboard {
  enabled = false
  frozen = false
  private panels:HTMLCanvasElement[] = []
  private frames:Frame[] = []
  private history:Frame[][] = []
  private samples:Samples = {}
  private jobs:string[] = []
  private held = new WeakMap<object,number>()
  private last = 0
  private sequence = ''
  latest:ReturnType<Dashboard['summary']>|null = null

  private renderer:WebGLRenderer
  private hooks:{clock:Clock|null}
  private timers:Timers
  constructor(renderer:WebGLRenderer, hooks:{clock:Clock|null}, timers:Timers) {
    this.renderer = renderer
    this.hooks = hooks
    this.timers = timers
    addEventListener('keydown',e=>{
      if (e.key !== 'F3' || e.altKey || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      if (e.repeat) return
      if (e.shiftKey && this.enabled && this.latest) {
        this.frozen = !this.frozen
        this.reset()
        this.paint()
      } else this.toggle(!this.enabled)
    })
    document.addEventListener('visibilitychange',()=>this.reset())
    addEventListener('resize',()=>this.reset())
  }
  toggle(on:boolean) {
    this.enabled = on
    this.frozen = false
    this.reset()
    this.latest = null
    this.paint()
  }
  reset() {
    this.last = 0
    this.samples = {}
    this.frames = []
    this.history = []
    this.jobs = []
    this.sequence = ''
    this.held = new WeakMap()
  }
  get active() { return this.enabled && !this.frozen && !document.hidden }
  // Use the product's own watch.js. The library temporarily changes laps during culling.
  run(job:Job|'show',timer:Stopwatch,scene:Scene,work:()=>void) {
    if (!this.active) return timer.run(work)
    const eye = job==='left'||job==='right'
    const info = this.renderer.info, auto = info.autoReset
    const {calls,triangles} = info.render
    const before = this.hooks.clock
    let part = 'page', animation = 0
    const start = performance.now()
    let since = start
    const lap = (next:string) => {
      const previous = part
      if (job === 'step') {
        const now = performance.now()
        if (animations.has(part)) animation += now-since
        since = now
      }
      part = next
      if (eye && next !== 'sieve') timer.lap(Object.hasOwn(passes,next) ? next : 'other')
      return previous
    }
    // The local stage draws opaque and transparent subsets separately.
    // Three replaces the scene render list on every call, so take their union.
    const after = scene.onAfterRender
    const visible = job==='left' ? new Set() : null
    if (visible) scene.onAfterRender = function(...args) {
      after.apply(this,args)
      if (part!=='scene') return
      const list = args[0].renderLists.get(scene,0)
      for (const group of [list.opaque,list.transparent,list.transmissive]) for (const item of group) visible.add(item.object)
    }
    if (job!=='show') this.jobs.push(job)
    info.autoReset = false
    this.hooks.clock = {lap,tally(){},sifted(){}}
    try {
      timer.run(work,eye?'other':job)
    } finally {
      if (visible) scene.onAfterRender = after
      this.hooks.clock = before
      info.autoReset = auto
    }
    sample(this.samples,job,performance.now()-start)
    if (job==='step') sample(this.samples,'animation',animation)
    if (eye || job==='show') {
      sample(this.samples,job+'Calls',info.render.calls-calls)
      sample(this.samples,job+'Triangles',info.render.triangles-triangles)
    }
    if (visible) sample(this.samples,'visible',visible.size)
  }
  source(pair:object,now:number) { if(this.active) this.held.set(pair,now) }
  frame(now:number,period:number,pair:object,scale:number) {
    if (this.active && period && this.last) {
      const source = this.held.get(pair), gap = now-this.last
      const jobs = this.jobs.join('+') || 'show'
      this.frames.push({gap,age:source===undefined?null:now-source,scale,jobs,missed:missed(gap,period)})
      this.sequence = (this.sequence+' '+(jobs==='show'?'·':this.jobs.map(j=>j[0].toUpperCase()).join('+'))).trim().slice(-38)
    }
    this.last = this.active && period ? now : 0
    this.jobs.length = 0
  }
  report(info:Info,period:number,disjoint:boolean) {
    if (!this.active || !this.frames.length) return
    this.history.push(this.frames)
    if (this.history.length>60) this.history.shift() // one minute at tell() cadence
    this.latest = this.summary(info,period,disjoint)
    this.frames = []
    this.samples = {}
    this.paint()
  }
  private summary(info:Info,period:number,disjoint:boolean) {
    const ms = this.frames.reduce((sum,f)=>sum+f.gap,0)
    const rate = (job:string) => Math.round(1000*this.frames.filter(f=>f.jobs.includes(job)).length/ms)
    const gaps = this.history.flatMap(batch=>batch.map(f=>f.gap))
    const gpu:Samples = {}
    for (const side of ['left','right','show','dark'] as const) {
      for (const [name,values] of Object.entries(this.timers[side].parts)) if (name!=='step') (gpu[name] ??= []).push(...values)
    }
    return {...info,period,sequence:this.sequence,refresh:rate(''),steps:rate('step'),pairs:rate(info.single?'left':'right'),
      scale:this.frames.at(-1)!.scale, age:percentile(this.frames.flatMap(f=>f.age===null?[]:[f.age]),.5),
      missed:this.frames.reduce((a,f)=>a+f.missed,0),count:gaps.length,
      intervals:[.5,.95,.99].map(f=>percentile(gaps,f)!),
      cpu:medians(this.samples),gpu:medians(gpu),available:this.timers.left.available,disjoint,
      scales:this.history.map(batch=>batch.at(-1)!.scale),gaps:gaps.slice(-120)}
  }

  private paint() {
    const data = this.latest
    const n = data ? data.stereo ? 2 : 1 : 0
    while (this.panels.length>n) this.panels.pop()!.remove()
    if (!data) return
    while (this.panels.length<n) {
      const c = document.createElement('canvas')
      c.className = 'worlds-performance'
      c.width = 880
      c.height = 1100
      document.body.append(c)
      this.panels.push(c)
    }
    for (const [i,c] of this.panels.entries()) {
      const w = Math.min(440, (innerWidth/n)*.94, innerHeight*.76)
      c.style.cssText = `position:fixed;inset:2vh auto auto calc(`+i*100/n+`vw + 1vw);width:`+w+`px;height:auto;pointer-events:none;z-index:2000`
      c.setAttribute('aria-label',`Worlds performance: `+data.refresh+' refreshes, '+data.steps+' steps and '+data.pairs+' completed views per second')
      if (i) c.getContext('2d')!.drawImage(this.panels[0],0,0)
      else draw(c.getContext('2d')!,data,this.frozen)
    }
  }
}

type Snapshot = NonNullable<Dashboard['latest']>
function draw(g:CanvasRenderingContext2D,d:Snapshot,frozen:boolean) {
  const mint='#76f4cf', amber='#ffbc71', pale='#edf5fc', grey='#a3b6cc', blue='#89bbff'
  g.setTransform(2,0,0,2,0,0)
  g.clearRect(0,0,440,550)
  const box=(x:number,y:number,w:number,h:number,color:string)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const text=(label:string,x:number,y:number,color=pale,size=12,right=false)=>{
    g.fillStyle=color
    g.textAlign=right?'right':'left'
    g.font='bold '+size+'px monospace'
    g.fillText(label,x,y)
  }
  const ms=(x?:number|null)=>x==null?'—':x.toFixed(2)
  const count=(x?:number)=>x==null?'—':x.toLocaleString('en-US')
  box(0,0,440,550,'rgba(8,17,29,.95)')
  box(0,0,440,3,frozen?amber:mint)
  text(frozen?'Ⅱ HOLD':'● LIVE',16,24,frozen?amber:mint)
  text(d.name.slice(0,23),88,24)
  text(d.single?'MOUSE':d.borrowed?'REPROJECT':'TWO EYES',424,24,blue,12,true)
  const metrics = [['REFRESH /s',d.refresh],['STEPS /s',d.steps],[d.single?'VIEWS /s':'PAIRS /s',d.pairs],['AGE ms',d.age?.toFixed(1)??'—']]
  metrics.forEach(([k,v],i)=>{text(String(k),16+i*107,51,grey,11);text(String(v),16+i*107,79,i===0?mint:pale,25)})
  text('FRAME INTERVAL  ms',16,105,grey)
  text('~'+d.missed+' missed  ·  target '+ms(d.period),424,105,amber,12,true)
  const max=Math.max(d.period*2,...d.gaps)
  box(16,114,408,46,'#142537')
  d.gaps.forEach((v,i)=>{const h=46*v/max; box(16+(120-d.gaps.length+i)*3.4,160-h,2.5,h,missed(v,d.period)?amber:mint)})
  box(16,160-46*d.period/max,408,1,'#ffffffaa')
  d.intervals.forEach((v,i)=>text(['P50','P95','P99'][i]+' '+ms(v),16+i*107,180,pale))
  text('n='+d.count,424,180,grey,11,true)
  box(16,192,408,1,'#354557')
  text('CPU  ms / job',16,213,blue)
  text('GPU  ms / pass',231,213,mint)
  const cpu = {Step:d.cpu.step,'  Animation':d.cpu.animation,Left:d.cpu.left,Right:d.cpu.right,Present:d.cpu.show}
  Object.entries(cpu).forEach(([k,v],i)=>{text(k,16,235+i*18,grey);text(ms(v),202,235+i*18,pale,12,true)})
  const rows = {...passes,show:'Present'}
  const peak=Math.max(...Object.values(d.gpu))
  if (!d.available || d.disjoint || !Object.keys(d.gpu).length) text(!d.available?'Timers unavailable':d.disjoint?'Clock interrupted':'Waiting for timers',231,237,amber)
  else Object.entries(rows).forEach(([key,label],i)=>{
    const y=235+i*18, value=d.gpu[key]
    if (value && peak) box(231,y-11,132*value/peak,14,'#174b49')
    text(label,231,y,value==null?grey:pale)
    text(ms(value),424,y,mint,12,true)
  })
  text('LEFT VIEW',16,332,blue,11)
  ;[['Draw calls',d.cpu.leftCalls],['Triangles',d.cpu.leftTriangles],['Visible objects',d.cpu.visible]].forEach(([label,v],i)=>{
    text(String(label),16,350+i*17,grey);text(count(v as number),202,350+i*17,pale,12,true)
  })
  if (!d.single) text('Right eye   '+count(d.cpu.rightCalls)+' calls   '+count(d.cpu.rightTriangles)+' triangles',16,408,grey)
  g.translate(0,30)
  box(16,396,408,1,'#354557')
  text((d.pinned?'PINNED ':'SCALE ')+Math.round(100*d.scale)+'%',16,417,mint)
  box(130,402,294,20,'#142537')
  d.scales.forEach((s,i)=>box(130+(60-d.scales.length+i)*4.9,422-20*s,4.5,20*s,blue))
  text('JOBS '+d.jobs+'   JOIN '+d.level+'   INPUT '+d.tracking.toUpperCase(),16,445,grey)
  text(d.sequence,16,466,amber,14)
  box(0,480,440,40,'#16293b')
  text('F3  hide    Shift F3  '+(frozen?'resume':'hold'),16,505)
  text('S step  L/R eyes',424,505,grey,11,true)
}
