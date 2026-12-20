declare module 'engine' {
  import type * as T from 'three'
  export type Settings = {realm:number, seed:number, strain:number, x:number, z:number, yaw:number, room?:number, [key:string]:unknown}
  export type View = {width:number, height:number, ipd:number, x:number, y:number}
  export type Frame = {settings:Settings, time:number, body:{x:number, z:number}, head:{position:T.Vector3, quaternion:T.Quaternion}, view:View, scale:number}
  export type Member = {plan:{name:string}, task:string, position:{x:number, y:number, z:number}, rig:{mesh:T.Mesh}}
  export type Engine = {
    renderer:T.WebGLRenderer, world:T.Scene, stats:{tiles:number, nearby:number, objects:number}
    sightings:{center:{x:number, y:number, z:number}, members:Member[]}[]
    floorY(x:number, z:number):number
    constrain(x:number, z:number, eye:number):[number, number]
    eyes:{
      plan(s:Settings, body:{x:number, z:number}):void, tile(s:Settings):number
      world(eye:0|1, frame:Frame):void, show(q:T.Quaternion, view:View, both?:boolean):void
      lens(out:T.Matrix4, eye:0|1, view:View, wider?:number):T.Matrix4
      readonly waiting:number, readonly bare:boolean, readonly ready:boolean
    }
  }
  export function createReverieEngine(three:typeof T, canvas:HTMLCanvasElement, context:WebGL2RenderingContext):Engine
  export function recipe(realm:number, seed?:number, patch?:object):Settings
  export function invent(seed:number, realm?:number):Settings
  export const lands:{name:string, seed:number, description:string}[]
}
