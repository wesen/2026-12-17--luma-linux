// What the two pages say to each other. They share an address and a Chrome
// profile, so the browser passes these on by itself.
export type ToWorld =
  | {do:'visit', realm:number, seed?:number}
  | {do:'invent'}
  | {do:'set', room?:number, pace?:number}
  | {do:'recenter' | 'animals' | 'pause'}
  | {do:'key', key:string, code:string, shift:boolean, down:boolean}
export type Status = {
  at:'status', realm:number, name:string, seed:number, room:number, pace:number, paused:boolean, stereo:boolean
  fps:number, worlds:number, scale:number, cost:{world:number, show:number}, tracking:'steady' | 'unsteady' | 'missing'
  nearby:{name:string, task:string, away:number}[], loading:number
}
export const channel = () => new BroadcastChannel('reverie-luma')
/** Keys the page in the glasses understands. The remote passes these on. */
export const KEYS = new Set(['w', 'a', 's', 'd', 'e', 'q', 'shift', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'r', 'x', 'n', 'b', 'l', ' ',
  'c', 'g', 't', 'enter', ',', '.', '<', '>', '[', ']', '-', '=', '+', '0', ')'])
