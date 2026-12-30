// What the page has to know about the world that it shows. There are two of them: six small lands (six.ts), and one long one (long.ts).
import type {Vec} from '../../reverie/luma/pilot.ts'
import type {TwoEyes} from './eyes.js'
import type {Door, Page, Thing} from './wander.ts'

export type Spot = {x:number, z:number, turn:number, floor?:number}
export type Note = {at:Vec, page:Page}
export interface Land {
  readonly name:string
  /** The heading of the menu. saying: what is said on arrival, if the land does not speak for itself. */
  readonly title:string
  readonly saying:string
  readonly stage:TwoEyes
  readonly ground:{floorY(x:number, z:number):number, constrain(x:number, z:number):[number, number]}
  /** What one can look at and read about. */
  readonly things:Thing[]
  /** Arches that lead to another land. */
  readonly doors:readonly Door[]
  /** Seconds since one came here. */
  clock:number
  high(x:number, z:number):number
  /** The name under which the journal keeps this place. */
  region(x:number, z:number):string
  /** Shows the notes that the wearer has written here. */
  pin(notes:Note[]):void
  /** One step of time, before the stage moves everything. */
  step(dt:number, position:Vec, turn:number, way:Vec):void
  /** This visit has come to its end, and the next one begins. */
  over?:boolean
  /** The wearer has been put here. */
  arrive?(spot:Spot):void
  /** After arrive(): lets everything grow that one sees from there, for so many milliseconds, and says how much of it is there, from 0 to 1. Without it, the land is there at once. */
  grow?(ms:number):number
  /** Work for so many milliseconds that nobody waits for, after the picture is out. */
  /** more: so many milliseconds for what nobody needs yet, if everything around the wearer is there. */
  spare?(ms:number, x:number, z:number, more?:number):void
  /** Prepares the land for so many milliseconds. Gives how much is done, from 0 to 1. Until then there is nothing to see. */
  load?(ms:number):number
}
export interface Realm {
  /** Where the menu can take the wearer, in order, and what these places are called. */
  readonly names:readonly string[]
  readonly titles:Readonly<Record<string, string>>
  /** The land in which the place with this name lies. */
  open(name:string):Land
  start(name:string, door:number):Spot
}
