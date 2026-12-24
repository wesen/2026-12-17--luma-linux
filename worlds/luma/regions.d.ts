import type {Door} from './wander.ts'
export type Told = {pins:([number, number, number] | null)[]}
export type Region = {
  title:string, saying:string, water:number | null, doors:Door[], part:unknown, where:{state:{seed:number, ground:unknown, habitat:unknown, water:number | null}}
  wonder:{at:number[], title:string, radius:number}, high(x:number, z:number):number
}
type Copy = {name:string, matrix:number[], shape:unknown, self?:{at:{x:number, y:number, z:number}}}
export type Graph = {each(f:(node:Copy) => void):void, find(name:string):Copy[]}
export declare const EYES:number, REACH:number, PINS:number, ORDER:string[], REGIONS:Record<string, (told:Told) => Region>
export declare function pinned(told:Told, zero:number):unknown[]
export declare function solids(of:{graph:Graph, high:(x:number, z:number) => number, title:string, positionsOf:(node:Copy) => ArrayLike<number> | null}):(x:number, z:number) => Iterable<[number, number, number]>
