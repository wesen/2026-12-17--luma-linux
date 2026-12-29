import type {Page} from './wander.ts'
export type Living = {name:string, title?:string, meters:number, at:[number, number], radius:number, palette:string, build:() => unknown, room:number[][], seed:number, see:number, tells?:Record<string, Partial<Page>>, walks?:{from:number, to:number, side:number}}
export declare const KINDS:Record<string, unknown>, TABLE:Record<string, unknown[]>, PLACES:Living[], FIXED:{kind:string, meters:number, at:number[]}[], NOTES:{meters:number, at:number[], text:string}[], GIANT:[number, number, number]
export declare function clear(x:number, z:number):number
export declare function growth(heights:unknown):unknown
export declare function friend():unknown
