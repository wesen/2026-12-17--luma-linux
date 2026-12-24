// Large letters that stand in the landscape, over the way. One walks towards them, and they are gone before one is there. No frame and no panel: they belong to the place.
import {Board, letters as sans, px} from './board.ts'
import type {Vec} from '../../reverie/luma/pilot.ts'

const serif = (size:number, weight = 500, style = '') => sans(size, weight).replace(/"Noto Sans".*$/, '"EB Garamond", "Iowan Old Style", Georgia, serif').replace(/^/, style ? style + ' ' : '')
export type Saying = {title:string, text:string, at:Vec, turn:number, size?:number, seconds?:number}
export class Lettering {
  board = new Board(1.75, .5)
  /** What can be read at this moment. */
  now:Saying | null = null
  private queue:Saying[] = []
  private age = 0
  private leaving = 0
  /** size: how wide the letters are, as a factor. The usual one is for 13 meters. */
  say(what:Saying) { if (this.now && this.leaving <= 0 && this.age > 5) this.leaving = .001; this.queue.push(what); if (this.queue.length > 2) this.queue.shift() }
  clear() { this.now = null; this.queue = []; this.board.mesh.visible = false }
  /** Lets go of what is there. */
  end() { if (this.now && !this.leaving) this.leaving = .001 }
  step(dt:number, eye:Vec) {
    const {mesh} = this.board
    if (!this.now) { const next = this.queue.shift(); if (!next) { mesh.visible = false; return } this.now = next; this.age = this.leaving = 0; this.paint(next); mesh.position.set(...next.at); mesh.rotation.set(0, next.turn, 0); mesh.scale.setScalar(next.size ?? 4.2); mesh.updateMatrixWorld() }
    const {at, seconds = 15, size = 4.2} = this.now, far = Math.hypot(at[0] - eye[0], at[2] - eye[2]); this.age += dt
    if (!this.leaving && (this.age > seconds || far < 1.35 * size || far > 60)) this.leaving = .001
    if (this.leaving) this.leaving += dt
    const seen = Math.min(1, Math.max(0, (this.age - .3) / 1.8)) * Math.max(0, 1 - this.leaving / 1.3); mesh.visible = seen > .004; mesh.material.opacity = seen * seen * (3 - 2 * seen)
    if (this.leaving > 1.35) this.now = null
  }
  private paint({title, text}:Saying) {
    this.board.draw(title + '\n' + text, c => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
      const put = (what:string, y:number, size:number, weight:number, style = '') => {
        c.font = serif(size, weight, style); const wide = c.measureText(what).width, most = px(1.68); if (wide > most) c.font = serif(size * most / wide, weight, style)
        // A dark edge and a soft shadow, so that the letters can be read in front of a bright sky as well.
        c.shadowColor = 'rgba(10,18,32,.8)'; c.shadowBlur = px(.02); c.strokeStyle = 'rgba(14,24,40,.85)'; c.lineWidth = px(size * .11); c.strokeText(what, px(.875), px(y)); c.shadowBlur = 0; c.fillStyle = '#fff8e8'; c.fillText(what, px(.875), px(y))
      }
      if (title) put(title, text ? .19 : .25, .165, 600); if (text) put(text, title ? .355 : .25, title ? .072 : .09, 500, 'italic')
    })
  }
}
