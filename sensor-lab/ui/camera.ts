// What the camera worker and the page say to each other.
export type Hand = {side:'left' | 'right', sure:number, gap:number, pinch:boolean, points:[number, number][], world:[number, number, number][]}
export type ToWorker = {canvas:OffscreenCanvas, url:string}
export type FromWorker = {shape:string, shown:number, kb:number}

/** Which of a hand's 21 points are joined: palm, then thumb to little finger. */
export const BONES = [[0, 1], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8],
  [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20]]
