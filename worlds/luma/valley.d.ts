export type Chapter = {id:string, title:string, says:string, palette:string, loud:number, wide:number}
export type Sky = {part:number, a:string, b:string, t:number, sun:number[], mist:number, hour:number, loud:number, hills:number, growths:number, prints:number, air:Air}
/** The hue of the light, and what else the composed chapters say about it (compose.js). All of it is 0 elsewhere. */
export type Air = {sunHue:number[], shadeHue:number[], dusk:number[], halo:number[], leafy:number, canopy:number, mirror:number, lowmist:number, hills:number, clouds:number, starry:number, still:number}
export declare const CHAPTERS:Chapter[], LENGTH:number, MIDDLES:number[], CLEARINGS:number[][]
export declare function smooth(a:number, b:number, x:number):number
export declare function wayAt(meters:number):{x:number, z:number, turn:number, part:number}
export declare function toWay(x:number, z:number):{far:number, side:number, meters:number, part:number}
export declare function chapterAt(part:number):Chapter
export declare function skyAt(part:number):Sky
export declare function trailAt(part:number):number
export declare function printsAt(part:number):number
export declare function wideAt(part:number):number
export declare function wadesAt(meters:number):boolean
export declare function quietAt(meters:number):number
export declare function showsAt(meters:number):{x:number, z:number, heading:number, light:number, from:number, to:number} | null
export declare function planned(x:number, z:number):number
export declare function landsAt(part:number):{a:Chapter, b:Chapter, t:number}
export declare class Heights { static SIDE:number; at(x:number, z:number):number }
export declare function composedAt(meters:number):boolean
export declare function wallField(x:number, z:number):{s:object, w:{meters:number, part:number, side:number, far:number}, k:number, u:number, n:number, rise:number, dug:number, wall:number}|null
/** How many meters beyond the place where one can still walk this is. Below 0 everything is fine. */
export declare function beyond(x:number, z:number, sides:number):number
export declare function spotOf(meters:number, off?:number):[number, number]
