import type {Page, Thing} from './wander.ts'
import type {Graph} from './regions.js'
export declare function pageOf(name:string):Page | null
export declare function things(graph:Graph, boundsOf:(node:{matrix:number[], shape:unknown}) => [number, number, number, number] | null):Thing[]
