// A visit runs one product's modules for the lifetime of the document.
// Keep its workers, worklet, type registry and shader generators together.
import {binocular} from './binocular.js'
import {tuning,numbers,tableNoise,rests} from './visit-options.js'
import {rotate} from '../../reverie/luma/pilot.ts'

export async function visit(params, pilot) {
  const product = params.get('product') ?? 'book'
  if (!['book','understorey','ninety-nine'].includes(product)) throw Error('Unknown collection')
  const root = new URL('build/visits/' + product + '/', location.href)
  // The book runs on the library of the long walk. Each game brings its own.
  const library = product === 'book' ? new URL('build/visits/lib/', location.href) : new URL('lib/', root)
  const load = file => import(new URL(file + '.js', library).href)
  const progress = text => document.querySelector('#loading').textContent = text
  await load('even')
  const R = await load('reverie')
  await R.compiler()
  // Native stages schedule sun and lamp maps in draw, not in the local sun job.
  class Eyes extends binocular(R.Stage) { sun() {} }
  // The importer writes these choices into the stages of the games. The shared stage asks for them.
  class BookEyes extends Eyes {
    constructor(settings) {
      super(settings)
      this.tuning = tuning
      if (tuning.noise) this.U.numbers = this.waterU.numbers = {value:numbers()}
      if (tuning.motion) this.rests = node => rests(this,node)
    }
    tailor(text) { return tuning.noise ? tableNoise(text) : text }
    halos() { return tuning.post ? [2.2] : super.halos() }
    // Both eyes see the same shadows, so only the first one may renew them.
    darkens() { return !this.metered && super.darkens() }
    tick(...now) { this.steps = (this.steps ?? 0)+1; super.tick(...now) }
  }
  let host, world, name, title, spawn, lamp, walk, feet, again, shift, next, carried
  let map, been, offPage, collecting, chapter
  const things = []
  if (product === 'book') {
    const id = params.get('scene') ?? 'valley28-4'
    const chapters = await (await fetch(new URL('chapters.json',root))).json()
    const scenes = Object.keys(chapters)
    if (!scenes.includes(id)) throw Error('Unknown scene')
    chapter = chapters[id]
    name = 'book/' + id
    title = 'Chapter '+chapter+' · '+id
    collecting = id.startsWith('game28-')
    next = '?product=book&scene=' + scenes[(scenes.indexOf(id)+1)%scenes.length]
    progress('Growing ' + id)
    const source = await fetch(new URL('scenes/'+id+'.js',root))
    if (!source.ok) throw Error('Scene missing')
    const code = await source.text()
    const {missing, fetched, here} = await load('later')
    await fetched(...missing(code))
    const api = {...R, ...here}, {partAndPlace} = await load('judge')
    let shown, options
    // Same binding rules as checks/run.mjs. Only pinned, installed examples.
    new Function(...Object.keys(api),'show','{'+code+'\n}')(...Object.values(api),(thing,where,more)=>{
      shown = partAndPlace(thing,where)
      options = more
    })
    const s = shown.where.state, ground = s.ground ?? s.base ?? 0
    const graph = R.compile(shown.part,{seed:s.seed,ground,habitat:s.habitat,...options})
    const stage = new BookEyes(shown.where)
    const session = stage.session = R.sessionFor(shown,graph,{height:R.reader(ground),land:ground,water:s.water??-Infinity,onChange:()=>stage.show(graph)})
    if (id === 'storey26-1') {
      const {Feet} = await load('feet')
      feet = new Feet({land:ground,height:R.reader(ground),level:s.water,find:n=>graph.find(n)})
    }
    stage.show(graph)
    if (session.agents.length) session.warm(1)
    host = {stage,graph,session,clock:1}
    const {Listening} = await load('listen')
    host.ear = new Listening(host)
  } else {
    const {floorOf, floorCode, readFloor} = await load('floorcode')
    const given = params.has('code') ? readFloor(params.get('code')) : floorOf(1)
    if (!given) throw Error('Unknown floor or night')
    const night = product === 'ninety-nine'
    // Between two nights there is nothing. In the glasses, black is what one does not see.
    if (night) document.documentElement.style.background = document.body.style.background = '#000'
    name = product+'/'+floorCode(given)
    title = (night?'Night ':'Floor ')+given.seed
    next = '?product='+product+'&code='+floorCode(floorOf(night?given.seed%99+1:given.seed+1))
    progress(night?title:'Planning '+title)
    const {Host,MapSheet} = await load('wander')
    const {islandOf} = await load('ownplan')
    world = islandOf(given)
    await world.prepare(step=>progress(night?title:title+' · '+step))
    host = new Host()
    host.Stage = Eyes
    await host.make(world,step=>progress(night?title:title+' · '+step))
    const {Feet,Net,solids,waysOver,handholds,wayOut} = await load('feet')
    const s = host.stage.settings, land = s.ground ?? s.base ?? 0, height = R.reader(land)
    const rocks = solids(world.grown.layers,world.trunks)
    feet = new Feet({land,height,level:s.water,near:(x,z)=>[...rocks(x,z),...world.now.dark?.stands??[]],
      holds:world.holds??handholds(world),holes:world.holes,roof:world.roofs,leads:waysOver(world),
      out:s.water==null?null:wayOut(world,height,{level:s.water}),find:n=>host.graph.find(n)})
    const {Been} = await load('been')
    offPage = (await load('logbook')).offPage
    been = new Been(world,new Net(world,height,rocks),floorCode(given))
    addEventListener('pagehide',()=>been.store())
    // MapSheet measures its element to scale the trail. Only attach it while drawing.
    const sheet = new MapSheet(title)
    map = c=>{
      const side = c.canvas.height, left = (c.canvas.width-side)/2
      Object.assign(sheet.el.style,{position:'fixed',visibility:'hidden',width:side+'px'})
      document.body.append(sheet.el)
      try {
        if (!sheet.world) sheet.draw(world)
        sheet.trail(been.steps,{at:[feet.x,feet.z],turn:walk.at.turn},been)
        for (const layer of [sheet.canvas,sheet.ink]) c.drawImage(layer,left,0,side,side)
      } finally { sheet.el.remove() }
    }
    if (night) again = (await load('school')).again
    if (night) carried = (await load('ride')).carried
    shift = await load('shift')
    walk = {world,stage:host.stage,feet_:feet,mode:'walk',actor:{touch(){host.stale=true}},light_:on=>lamp.toggle(on)}
    lamp = new shift.HandLamp(walk)
    // The nights are white, and by lantern many of those who live here do nothing. So it is lit only for whoever wants it.
    if (night) lamp.toggle(false)
    const vista = world.vistas?.find(v=>v.key==='arrival')
    const [x,z] = world.start.at
    spawn = vista ? viewOf(vista) : {x,z,turn:world.start.turn*Math.PI/180+Math.PI}
  }
  function viewOf({from:[x,,z],look:[a,,b]}) { return {x,z,turn:Math.atan2(x-a,z-b)} }
  const {stage,graph,session,ear} = host
  const high = (x,z)=>stage.footing(x,z,feet?.y??1e9)??0
  spawn ??= viewOf(stage.settings)
  const visitor = graph.find(collecting?'guest':stage.source?.walker??'traveler').find(n=>n.self)
  if (collecting) {
    const {x,z} = visitor.self.at
    spawn = {x,z,turn:0}
  }
  host.head = ()=>{
    const {position:at,quaternion:q}=pilot.head()
    return {at,right:rotate(q,[1,0,0]),up:rotate(q,[0,1,0]),front:rotate(q,[0,0,-1])}
  }
  const sound = ()=>{if (!ear.on) ear.start()}
  addEventListener('keydown',sound)
  addEventListener('pointerdown',sound)
  addEventListener('pagehide',()=>ear.stop())
  for (const w of [...world?.wonders??[],...world?.finds??[]]) {
    const [x,z]=w.at
    const page = offPage(w.key)
    const text = [page?.text,w.words,w.about,w.title,w.key].find(t=>typeof t==='string')
    things.push({at:[x,(w.y??high(x,z))+1,z],radius:w.room??2,
      page:{id:name+'/'+w.key,title:page?.title??w.title??w.name??w.key,group:title,lives:'',text}})
  }
  // Whoever sits in the last train is carried by it (ride.js), and his head goes along with the car. The pair that is on the display stays there for some more refreshes,
  // so it goes along too, with the place from which it was drawn. Otherwise the window before him would tremble. After a cut there is no old picture.
  let seat = null
  const rides = (dt,position)=>{
    const ride = carried?.(world,dt)
    if (!ride) return seat = null
    const {body} = pilot, [x,y,z] = ride.eye, by = [x-body.x,y-pilot.height-body.lift,z-body.z]
    seat = y
    body.x = x
    body.z = z
    body.lift = 0
    pilot.height = y
    if (ride.turned) body.turn += Math.PI
    if (ride.cut) stage.forget()
    else {
      const {from,look,gaze} = stage.eyes ?? {}
      for (const p of stage.pairs.flatMap(q=>q.sides.map(s=>s.eye.position))) { p.x += by[0]; p.y += by[1]; p.z += by[2] }
      for (const p of new Set([from,look,gaze?.from,gaze?.look])) if (p) by.forEach((d,i)=>{ p[i] += d })
    }
    position.splice(0,3,...pilot.head().position)
    Object.assign(feet,{x,z,y:y-pilot.eye,air:false,rise:0,dip:0,low:0})
    if (ride.over) land.over = true
    return ride
  }
  const ground = {
    floorY:(x,z)=>seat!==null ? seat-pilot.eye : feet ? feet.y-feet.low-feet.dip : Math.max(high(x,z),(stage.settings.water??-Infinity)-.95),
    constrain:(x,z)=>[x,z],
    advance:feet && ((dt,east,south)=>{
      if (seat!==null) return [pilot.body.x,pilot.body.z]
      feet.go(dt,east,south)
      return [feet.x,feet.z]
    })
  }
  // The corridor of the School comes back to where it began (again, in school.js). That happens in the same moment in which everything else in the world moves. The pair
  // that is on the display stays there for some more refreshes, so it goes along, with the place from which it was drawn. Otherwise it would be seen from 22 meters away.
  // And whoever lives here asks the stage where the eyes are, before they are put into their new place (hold, in binocular.js).
  const comesBack = position=>{
    const delta = again?.(feet.x,feet.z,feet.y)
    if (!delta) return
    const [dx,dz] = delta
    const {from,look,gaze} = stage.eyes ?? {}
    for (const p of [pilot.body,...stage.pairs.flatMap(q=>q.sides.map(s=>s.eye.position))]) { p.x += dx; p.z += dz }
    for (const p of new Set([from,look,gaze?.from,gaze?.look])) if (p) { p[0] += dx; p[2] += dz }
    position[0] += dx
    position[2] += dz
    feet.put(feet.x+dx,feet.z+dz,feet.y+.1)
  }
  const land = {
    stage,name,title,world,lamp,ground,high,things,doors:[],clock:host.clock,region:()=>name,
    saying:lamp?'Space jump   L lantern   G map   M menu':'M menu   P photo   N note',
    arrive:spot=>feet?.put(spot.x,spot.z,spot.floor??1e9),
    pin(notes) { this.things = [...things,...notes.map(n=>({...n,radius:.3}))] },
    step(dt,position,turn,way) {
      host.clock = this.clock
      if (!world) {
        const [x,,z] = position
        if (collecting) session.guest = {node:visitor,at:{x,y:high(x,z),z},heading:turn+Math.PI}
        return
      }
      world.clock = this.clock
      const ride = rides(dt,position)
      if (!ride) comesBack(position)
      const {x,y,z} = feet, heading = turn+Math.PI
      if (visitor) session.guest = {node:visitor,at:{x,y,z},heading}
      world.now.at = [x,z]
      // Somebody is there: from now on the last train waits its forty seconds, and then it leaves (lasttrain.js).
      world.now.met = true
      world.now.hour = (world.now.hour+dt/shift.SHIFT.pace*(world.now.dark?.slow??1))%24
      walk.at = {x:position[0],y:position[1],z:position[2],turn:heading,tilt:Math.asin(Math.max(-1,Math.min(1,way[1])))}
      lamp.step(dt)
      if (!feet.air && !ride) {
        been.step(x,z)
        been.visit(x,y,z)
        ear.walked(x,y,z,stage.underfoot(x,z,y))
      }
    }
  }
  document.querySelector('#loading').remove()
  return {watch:(await load('watch')).watch,card:R.Stage.card,land,lamp,feet,next,ear,map,chapter,realm:{names:[name],titles:{[name]:title},open:()=>land,start:()=>spawn}}
}
