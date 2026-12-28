// What runs beside the picture. The browser asks for 128 numbers for each ear, 375 times in a second, and it does not wait. So this program has a thread of its own,
// in which nothing else happens, and the page only sends it orders: a new list, a voice that begins, a head that has turned.
import { Ears } from './ears.js'

registerProcessor('ears', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.ears = new Ears(sampleRate); this.spent = 0; this.blocks = 0; this.loud = 0
    this.port.onmessage = ({ data }) => this.ears.take(data)
  }
  process(_, [[L, R]]) {
    const t0 = Date.now(); this.ears.fill(L, R ?? new Float32Array(L.length)); this.spent += Date.now() - t0
    for (let i = 0; i < L.length; i += 8) this.loud = Math.max(this.loud, Math.abs(L[i]), Math.abs((R ?? L)[i]))
    if (++this.blocks === 40) { this.port.postMessage({ busy: this.spent / (40 * 128 / sampleRate * 1000), loud: this.loud, voices: this.ears.voices.size }); this.blocks = this.spent = this.loud = 0 }
    return true
  }
})
