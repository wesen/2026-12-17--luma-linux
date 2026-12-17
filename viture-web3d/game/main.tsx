import * as T from 'three'
import {BridgeGlasses, createView, ultraStereo} from '../web/xr.js'
import {read, update} from './hud'
import {bullet, fleet, laser, lock, radius, scenery, spark} from './art'

const params = new URLSearchParams(location.search)
const view = {stereo: ultraStereo() ?? false, ipdMm: Number(params.get('ipd')) || 63}
const {renderer,camera,scene,render,optics} = createView(view)
scenery(scene,camera)
function layout(stereo:boolean) {
  view.stereo = stereo
  update({stereo})
}
layout(view.stereo)
addEventListener('resize',()=>layout(ultraStereo() ?? view.stereo))
const bridge = new BridgeGlasses('ws://127.0.0.1:8765',()=>{},(msg:string)=>notice(msg))
bridge.start()

type Foe = {mesh:T.Group,x:number,y:number,health:number,value:number}
type Shot = {mesh:T.Group,start:T.Vector3,target:T.Vector3,progress:number}
type Effect = {mesh:T.Mesh,velocity:T.Vector3,life:number}
const foes:Foe[]=[], shots:Shot[]=[], effects:Effect[]=[]
let time=0, waveTime=0, cooldown=0, incoming=0, flash=0, messageUntil=0
let manual = params.has('mouse'), lean=0
let audio: AudioContext | undefined
const keys = new Set<string>()
const mouse = new T.Vector2()
const home = new T.Vector3()
const facing = new T.Quaternion()
let center = true
function sound(from:number,to:number,seconds:number) {
  if(!audio) return
  const oscillator=audio.createOscillator(), gain=audio.createGain()
  oscillator.type='triangle'
  oscillator.frequency.setValueAtTime(from,audio.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(to,audio.currentTime+seconds)
  gain.gain.value=.09
  gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+seconds)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime+seconds)
}
function notice(warning:string){
  messageUntil=performance.now()+1500
  update({warning})
}
function spawn(wave:number) {
  waveTime=0
  incoming=1.5
  for (let row=0;row<3;row++) for (let col=-3;col<=3;col++){
    const mesh=fleet[row].clone()
    mesh.position.set(col*.49,(row-1)*.38,-5.7)
    const health=row===2 && wave>1 ? 2 : 1
    foes.push({mesh,x:col*.49,y:(row-1)*.38,health,value:(row+1)*100})
    scene.add(mesh)
  }
  if(wave===5){
    const mesh=fleet[1].clone()
    mesh.position.set(0,.93,-6.44)
    mesh.scale.setScalar(2)
    foes.push({mesh,x:0,y:.93,health:8,value:2000})
    scene.add(mesh)
  }
  update({wave})
  sound(330,880,.4)
}
function reset() {
  for(const items of [foes,shots,effects]){
    for(const {mesh} of items) scene.remove(mesh)
    items.length=0
  }
  time=cooldown=flash=lean=0
  update({phase:'active',score:0,combo:0,hull:3,hit:false,warning:''})
  center=true
  spawn(1)
}
function end(phase:'lost'|'clear'){
  const best=Math.max(read().best,read().score)
  update({phase,best})
  localStorage.setItem('starfall',String(best))
  sound(440,phase==='clear'?1320:65,.65)
}
function activate(){
  if(optics.calibrating)return
  audio ??= new AudioContext()
  void audio.resume()
  if(['ready','lost','clear'].includes(read().phase)) reset()
}
function togglePause(){
  if(read().phase==='active') update({phase:'paused'})
  else if(read().phase==='paused') update({phase:'active'})
}
addEventListener('pointerdown',activate)
addEventListener('pointermove',e=>mouse.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight))
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  keys.add(k)
  if(e.repeat)return
  if(k===' ')activate()
  if(k==='p')togglePause()
  if(k==='r'){center=true;mouse.set(0,0);notice('VIEW CENTERED')}
  if(k==='m'){manual=!manual;center=true}
  if(k==='v')layout(!view.stereo)
  if(k==='f')void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
})
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{keys.clear();if(read().phase==='active')togglePause()})

function pose(now:number, dt:number){
  const hardware=!manual && bridge.remote==='viture'
  const label=hardware?bridge.dof+'DOF':'MOUSE'
  if(read().control!==label){update({control:label});center=true}
  if(hardware && (!bridge.open || !bridge.last || bridge.last.s!==0 || now-bridge.lastAt>500)){
    if(read().warning!=='TRACKING LOST   /   M FOR MOUSE') update({warning:'TRACKING LOST   /   M FOR MOUSE'})
    center=true
    return false
  }
  if(now>messageUntil && read().warning)update({warning:''})
  if(hardware){
    const {p,q}=bridge.last
    camera.quaternion.set(q[1],q[2],q[3],q[0]).normalize()
    camera.position.fromArray(p)
    if(center){
      home.copy(camera.position)
      facing.copy(camera.quaternion).invert()
      center=false
    }
    camera.position.sub(home).applyQuaternion(facing)
    camera.quaternion.premultiply(facing)
  }else{
    camera.position.set(0,0,0)
    // Map the pointer's two coordinates to a direction within the play field.
    camera.rotation.set(mouse.y*.25,-mouse.x*.43,0,'YXZ')
  }
  const direction=Number(keys.has('d'))-Number(keys.has('a'))
  lean=T.MathUtils.damp(lean,direction*.22,16,dt)
  camera.position.x+=lean
  return true
}

function explode(foe:Foe){
  for(let i=0;i<16;i++){
    const mesh=spark.clone()
    mesh.position.copy(foe.mesh.position)
    mesh.scale.setScalar(.025)
    scene.add(mesh)
    effects.push({mesh,life:.48,velocity:new T.Vector3().randomDirection().multiplyScalar(Math.random()*1.2)})
  }
}
function fire(target:Foe){
  cooldown=.15
  const point=target.mesh.position
  const beam=laser.clone()
  const start=new T.Vector3(.35,-.2,-.85).applyQuaternion(camera.quaternion).add(camera.position)
  const path=point.clone().sub(start)
  beam.position.lerpVectors(start,point,.5)
  beam.scale.y=path.length()
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path.normalize())
  scene.add(beam)
  effects.push({mesh:beam,life:.075,velocity:new T.Vector3()})
  if(--target.health>0){sound(890,270,.09);return}
  explode(target)
  scene.remove(target.mesh)
  foes.splice(foes.indexOf(target),1)
  const combo=Math.min(5,read().combo+1)
  update({combo,score:read().score+combo*target.value})
  sound(520+combo*100,95,.18)
}
function attack(){
  const mesh=bullet.clone()
  const start=foes[Math.floor(Math.random()*foes.length)].mesh.position.clone()
  mesh.position.copy(start)
  scene.add(mesh)
  shots.push({mesh,start,target:camera.position.clone(),progress:0})
  incoming=2.6-read().wave*.25
}
function advance(dt:number){
  time+=dt
  waveTime+=dt
  cooldown-=dt
  flash-=dt
  incoming-=dt
  if(flash<=0 && read().hit)update({hit:false})
  const ray=new T.Ray(camera.position.clone(),camera.getWorldDirection(new T.Vector3()))
  let target:Foe|undefined,nearest=Infinity
  const w=read().wave
  for(const f of foes){
    const pos=f.mesh.position
    pos.set(f.x+.34*Math.sin(time*(.55+w*.13)),f.y+.08*Math.sin(time*2+f.x),
      -5.7+waveTime*(.08+w*.026)-f.y*.8)
    f.mesh.rotation.z=Math.sin(time*3+f.x)*.24
    if(pos.z>=-1.7){end('lost');return}
    const distance=ray.origin.distanceToSquared(pos)
    if(distance<nearest && ray.distanceToPoint(pos)<radius*f.mesh.scale.x){
      target=f;nearest=distance
    }
  }
  lock.visible=!!target
  if(target){
    lock.position.copy(target.mesh.position)
    if(cooldown<=0)fire(target)
  }
  if(!foes.length) {
    for(const shot of shots)scene.remove(shot.mesh)
    shots.length=0
    if(w===5){end('clear');return}
    spawn(w+1)
  }else if(incoming<=0)attack()
  for(let i=shots.length-1;i>=0;i--){
    const shot=shots[i]
    shot.progress+=dt/1.6
    shot.mesh.position.lerpVectors(shot.start,shot.target,shot.progress)
    shot.mesh.rotation.z=time*4
    if(shot.progress<1)continue
    scene.remove(shot.mesh)
    shots.splice(i,1)
    if(Math.abs(camera.position.x-shot.target.x)<.1){
      flash=.26
      update({hit:true,hull:read().hull-1,combo:0})
      sound(160,36,.3)
      if(!read().hull){end('lost');return}
    }else update({score:read().score+50})
  }
  for(let i=effects.length-1;i>=0;i--){
    const fx=effects[i]
    fx.mesh.position.addScaledVector(fx.velocity,dt)
    fx.life-=dt
    if(fx.life<=0){scene.remove(fx.mesh);effects.splice(i,1)}
  }
  if(shots.some(s=>s.progress>.28 && Math.abs(camera.position.x-s.target.x)<.1)){
    if(!read().warning.startsWith('DODGE'))notice('DODGE   ‹   MOVE SIDEWAYS   ›')
  }else if(read().warning.startsWith('DODGE'))update({warning:''})
}
let previous=performance.now()
renderer.setAnimationLoop((now:number)=>{
  const dt=T.MathUtils.clamp((now-previous)/1000,0,.05)
  previous=now
  const ready=pose(now,dt)
  if(ready && !optics.calibrating && read().phase==='active')advance(dt)
  if(read().phase!=='active')lock.visible=false
  render()
})
