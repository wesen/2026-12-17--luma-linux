export { numbers, tableNoise, rests } from './detail.js'

// Stage shaders are assembled at module load, before the first visit starts.
export function options(profile) {
  const all = profile === 'fast'
  return {
    noise: all || profile === 'noise',
    motion: all || profile === 'motion',
    post: all || profile === 'post',
    reuse: all || profile === 'reuse'
  }
}

export const tuning = options(new URLSearchParams(globalThis.location?.search).get('tune'))
