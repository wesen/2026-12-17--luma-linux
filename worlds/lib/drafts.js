// The air over the island, for whoever glides through it (gifts.js): the west wind, what rises where it meets a slope, the warm air out of the Hollow, the breath of the shell, and far out a wind from the sea that brings everybody back.
import { breathOf } from './breath.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// #region drafts
// The wind at a place, in meters per second, to the east, upwards and to the south. t: the clock of the world.
export function airOver(world, height, t) {
  const breath = breathOf(world), [wx, wz] = breath.wind.to, blow = world.options.wind, pit = world.regions.find(q => q.key === 'hollow')?.at, out = breath.out(t), breathes = (1 - ease(breath.lasts, breath.lasts + 9, out)) * ease(0, 3, out)
  return (x, y, z) => {
    const above = Math.max(0, y - Math.max(height(x, z), 0)), slope = (height(x + wx * 5, z + wz * 5) - height(x - wx * 5, z - wz * 5)) / 10          // the wind goes up where the land goes up in its direction, and close to the ground more than high above it
    const rises = clamp(slope * blow * 3.1, -.35, 3.6) * Math.exp(-above / 17), plume = 5.2 * breathes * (1 - ease(58, 96, Math.hypot(x, z))), warm = pit ? 2.4 * (1 - ease(9, 24, Math.hypot(x - pit[0], z - pit[1]))) * Math.exp(-Math.max(0, y - 25) / 50) : 0
    const r = Math.hypot(x, z) || 1, back = 9 * ease(world.reach * .84, world.reach * 1.04, r); return [wx * blow * 1.5 - x / r * back, rises + plume + warm, wz * blow * 1.5 - z / r * back]
  }
}
// #endregion
