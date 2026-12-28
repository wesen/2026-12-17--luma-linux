import type * as T from 'three'
export type View = {width:number, height:number, ipd:number, x:number, y:number, diagonal?:number}
export type Head = {position:T.Vector3, quaternion:T.Quaternion}
export declare const lens: (out:T.Matrix4, eye:number, view:View, near?:number, far?:number) => T.Matrix4
export declare class TwoEyes {
  static readonly card: T.WebGLRenderer
  constructor(place:unknown)
  settings: {style:unknown, [key:string]:unknown}
  front: T.Scene
  scene: T.Scene
  pairs: {borrowed?:boolean}[]
  readonly pairReady: boolean
  /** In which direction the body stood in the pair that is shown. */
  readonly turn: number
  /** false: a finished pair is only turned with the head, and does not follow its movement. */
  moves: boolean
  /** The right eye takes most of its picture from the left one. */
  lends: boolean
  /** There is only one eye, for a window. */
  single: boolean
  /** So far, in meters, the right eye then still draws things of its own. */
  reach: number
  show(graph:unknown): void
  tick(time:number, dt:number, pointer:{at:{x:number, y:number, z:number}, on:boolean}): void
  hold(head:Head, view:View, scale:number, turn?:number): void
  sun(): void
  world(eye:0 | 1): void
  present(head:Head, view:View, both?:boolean, dim?:number): void
  forget(): void
  photo(head:Head, wide:number, w:number, h:number, style:unknown): HTMLCanvasElement
  session: unknown
  readonly meshes: Map<unknown, {geometry:T.BufferGeometry}>
  dispose(): void
}
