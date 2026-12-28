import type {Pilot} from '../../reverie/luma/pilot.ts'
import type {Realm,Land} from './realm.ts'
import type {WebGLRenderer} from 'three'
export function visit(params:URLSearchParams,pilot:Pilot):Promise<{
  watch:typeof import("../lib/watch.js").watch
  chapter?:number, map?:(c:CanvasRenderingContext2D)=>void, card:WebGLRenderer, realm:Realm, land:Land, next:string,
  feet?:{jump():void,y:number}, lamp?:{toggle():void,on:boolean}, ear:{step(dt:number):void}
}>
