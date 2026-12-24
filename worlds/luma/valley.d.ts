export type Chapter = {id:string, title:string, says:string, palette:string, loud:number, wide:number}
export type Sky = {part:number, a:string, b:string, t:number, sun:number[], mist:number, hour:number, loud:number, hills:number, growths:number, prints:number}
export declare const CHAPTERS:Chapter[], LENGTH:number, MIDDLES:number[]
export declare function smooth(a:number, b:number, x:number):number
export declare function wayAt(meters:number):{x:number, z:number, turn:number, part:number}
export declare function toWay(x:number, z:number):{far:number, side:number, meters:number, part:number}
export declare function chapterAt(part:number):Chapter
export declare function skyAt(part:number):Sky
export declare function trailAt(part:number):number
export declare function printsAt(part:number):number
export declare function wideAt(part:number):number
export declare function planned(x:number, z:number):number
export declare function landsAt(part:number):{a:Chapter, b:Chapter, t:number}
export declare class Heights { static SIDE:number; at(x:number, z:number):number }
