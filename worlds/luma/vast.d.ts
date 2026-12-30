import {TwoEyes} from './eyes.js'
import type {Graph} from './regions.js'
/** m: 3 rows of 4 numbers. seen: from how far away it is drawn, or -1. */
export type Copied = {m:number[], x:number, y:number, z:number, radius:number, solid:number, seen:number, look:{v:{name:string, high:number, radius:number}}, fixed?:{kind:string, meters:number, at:number[]}}
export type Placed = {name:string, graph:Graph, meshes:Map<unknown, {geometry:import('three').BufferGeometry}>, at:[number, number], radius:number, awake:boolean, seen:boolean, always:boolean, hidden?:boolean}
export declare class Scenery {
  prepare():Generator<string | undefined>
  need(kind:string):Generator<string | undefined>
  rest(meters:number):Generator<string | undefined>
  settle():void
  solid(x:number, z:number):Iterable<[number, number, number]>
  named(x:number, z:number):Iterable<[string, Copied]>
  single:Copied[]
  count:number
  queue:unknown[]
}
export declare function lampsOf(from:number, clear:(x:number, z:number) => number):{x:number, z:number, palette:string}[]
export declare class Swarm {
  constructor(scenery:Scenery, kind:string, homes:{x:number, z:number, palette:string}[])
  awake:number
  all:{one:Copied, up:number}[]
  reset():void
  step(t:number, dt:number, x:number, z:number, calls:boolean, leave?:number):void
}
export declare class Hill {
  constructor(scenery:Scenery, kind:string, at:number[], more:{size?:number, palette:string, real?:number})
  one:Copied
  far:number
  step(x:number, y:number, z:number):void
}
export declare class Vast extends TwoEyes {
  constructor(where:unknown, made:{kinds:unknown, table:unknown, fixed:unknown, clear:(x:number, z:number) => number, growth?:(heights:unknown) => unknown})
  heights:{at(x:number, z:number):number}
  scenery:Scenery
  places:Map<string, Placed>
  sky:unknown
  breath:number
  add(name:string, thing:unknown, more:{at:number[], radius?:number, palette:string, seed?:number, always?:boolean, see?:number}):Placed
  step(x:number, z:number, now:number):void
  wade(x:number, z:number, now:number, strong?:number):void
  grow(ms:number, x:number, z:number):boolean
  readonly waiting:number
}
