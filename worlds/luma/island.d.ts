import type {Game} from './game.ts'
import type {Ground, Vec} from '../../reverie/luma/pilot.ts'
export declare const EYES:number, START:{x:number, z:number, turn:number}, LIGHTS:number[][], ground:Ground
export declare function sees(eye:Vec, at:Vec): boolean
export declare function island(told:() => Pick<Game, 'lights' | 'lamps' | 'awake' | 'glowOf'>, look?:unknown): {part:unknown, where:{state:{seed:number, ground:unknown}}}
export declare function bells(graph:unknown): Vec[]
export declare function strayed(): Vec[]
