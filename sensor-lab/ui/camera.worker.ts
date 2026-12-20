// Draws the camera away from the page's own thread. Each picture arrives together
// with the hands found in that same picture, so a skeleton never lags behind.
import {BONES, type FromWorker, type Hand, type ToWorker} from './camera'

type Picture = ImageBitmap | VideoFrame
let pen:OffscreenCanvasRenderingContext2D
let shown = 0, bytes = 0, shape = ''

/** Chrome's ImageDecoder takes less than half the time of createImageBitmap here. */
async function decode(jpeg:Uint8Array<ArrayBuffer>):Promise<Picture> {
  if (!('ImageDecoder' in self)) return createImageBitmap(new Blob([jpeg], {type: 'image/jpeg'}))
  const decoder = new ImageDecoder({data: jpeg, type: 'image/jpeg'})
  try { return (await decoder.decode()).image } finally { decoder.close() }
}

function drawHand({side, pinch, points}:Hand) {
  const {width, height} = pen.canvas, unit = width / 1920
  const at = (k:number):[number, number] => [points[k][0] * width, points[k][1] * height]
  pen.beginPath()
  for (const [from, to] of BONES) { pen.moveTo(...at(from)); pen.lineTo(...at(to)) }
  pen.lineCap = 'round'
  pen.strokeStyle = 'rgb(20 13 43 / .7)'; pen.lineWidth = 15 * unit; pen.stroke()      // readable over any background
  pen.strokeStyle = side === 'left' ? '#93f2da' : '#ffc894'; pen.lineWidth = 6 * unit; pen.stroke()
  for (let k = 0; k < points.length; k++) {
    const tip = pinch && (k === 4 || k === 8)
    pen.fillStyle = tip ? '#ff6fa6' : '#fff2ea'
    pen.beginPath(); pen.arc(...at(k), (tip ? 24 : 9) * unit, 0, 7); pen.fill()
  }
}

function show(picture:Picture, hands:Hand[], size:number) {
  const [w, h] = 'displayWidth' in picture ? [picture.displayWidth, picture.displayHeight] : [picture.width, picture.height]
  if (pen.canvas.width !== w || pen.canvas.height !== h) { pen.canvas.width = w; pen.canvas.height = h }
  pen.drawImage(picture, 0, 0)
  hands.forEach(drawHand)
  shown++; bytes += size; shape = `${w}×${h}`
}

onmessage = ({data:{canvas, url}}:MessageEvent<ToWorker>) => {
  pen = canvas.getContext('2d', {alpha: false})!
  const eye = new WebSocket(url)
  let busy = Promise.resolve()
  eye.binaryType = 'arraybuffer'
  eye.onopen = () => eye.send('next')
  eye.onmessage = async ({data}) => {
    await busy                                          // one is decoded while the next is on its way, and no more
    if (eye.readyState === WebSocket.OPEN) eye.send('next')
    const length = new DataView(data).getUint32(4), jpeg = new Uint8Array(data, 8 + length)
    const hands:Hand[] = length ? JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))).hands : []
    busy = decode(jpeg).then(picture => {
      try { show(picture, hands, jpeg.byteLength) } finally { picture.close() }
    }).catch(error => { console.warn('Skipped a picture:', error) })
  }
}
setInterval(() => {
  if (shown) postMessage({shape, shown, kb: Math.round(bytes / shown / 1024)} satisfies FromWorker)
  shown = bytes = 0
}, 1000)
