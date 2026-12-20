// What the two pages say to each other. They share an address and a Chrome
// profile, so the browser passes these on by itself.
import type {Key, Values} from './tune.ts'

export type ToWorld =
  | {do:'visit', realm:number, seed?:number}
  | {do:'invent'}
  | {do:'set', key:Key, value:unknown}
  | {do:'recenter' | 'animals' | 'pause' | 'reset'}
  | {do:'key', key:string, code:string, shift:boolean, down:boolean, repeat:boolean}
export type Status = {
  at:'status', realm:number, name:string, seed:number, values:Values, paused:boolean, stereo:boolean
  fps:number, worlds:number, scale:number, cost:{world:number, show:number}, tracking:'steady' | 'unsteady' | 'missing'
  nearby:{name:string, task:string, away:number}[], loading:number
}
export const channel = () => new BroadcastChannel('reverie-luma')
/** Keys the page in the glasses understands. The remote passes these on. */
export const KEYS = new Set(['w', 'a', 's', 'd', 'e', 'q', 'shift', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'r', 'x', 'm', 'escape', 'n', 'b', 'l', ' ',
  'c', 'g', 't', 'enter', ',', '.', '<', '>', '[', ']', '-', '=', '+', '0', ')'])
