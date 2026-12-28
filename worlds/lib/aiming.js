// What does a reader point at? With the pointer, or, while the mouse turns his head, with the middle of the picture. Several lenses and the question "Why?" want to know that.
import { isLand, isWater, grownThing, SKY } from './glance.js'
import { thingOf } from './logbook.js'
import { inked, clamp, PAPER } from './lenskit.js'
import { whereabouts } from './foodweb.js'

// Whose number is that? A copy of the scene, a thing in a block, or something that has grown.
export const ownerOf = (stage, id) => { for (const mesh of stage.meshes.values()) { const { array } = (mesh.whole ?? mesh.geometry).attributes.iData; for (let i = 0; i < mesh.nodes.length; i++) if (array[4 * i] === id) return mesh.nodes[i] } const it = stage.whose?.(id); return it ? it.node ?? grownThing(stage, it) : null }

// #region pointed
// Asks nine times in a second who stands at this point of the picture. Gives { kind: 'sky', 'water', 'land' or 'thing', id, far, node, thing, key }, or null as long as nobody has answered. key is another one whenever something else is meant.
export function pointed(k) {
  const { walk, stage, W, H } = k, [x, y] = k.aim, now = performance.now(), got = walk.point.answer; if (got) {
    const id = got.who[4], far = got.far[4], kind = far > SKY ? 'sky' : isWater(id) ? 'water' : isLand(id) ? 'land' : 'thing', node = kind === 'thing' ? ownerOf(stage, id) : null, thing = node && thingOf(node.node ?? node)
    k.hit = { kind: thing ? 'thing' : kind === 'thing' ? 'land' : kind, id, far, node: node?.node ?? node, thing, at: now, key: thing ? `${thing.node.path}|${node?.path ?? ''}` : kind }
  }
  if (now - (k.pointedAt ?? 0) > 110) { const u = 7 / W, v = 7 / H; if (walk.point.ask(stage, [clamp(x / W - u / 2, 0, 1 - u), clamp(1 - y / H - v / 2, 0, 1 - v), u, v])) k.pointedAt = now }
  return k.hit ?? null
}
// A small cross in the middle, as long as there is no pointer.
export const cross = (k, g) => { if (k.walk.aim) return; const [x, y] = k.aim; inked(g, 1.6, PAPER, g => { g.moveTo(x - 9, y); g.lineTo(x - 3, y); g.moveTo(x + 3, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y - 3); g.moveTo(x, y + 3); g.lineTo(x, y + 9) }) }
// #endregion

// Those of the crowds are drawn by the card, and the picture cannot be asked for them. But one knows where they are, so the nearest one around the pointer is meant. Asks seven times in a second. Gives { who, at, far } or null.
export function crowdAt(k, room = 34) {
  const now = performance.now(); if (now - (k.crowded ?? -1e9) < 140) return k.crowd; k.crowded = now; const [x, y] = k.aim, here = whereabouts(k.walk); let least = room; k.crowd = null
  for (const who in here) for (const { at, node } of here[who]) { if (node) continue; const p = k.paper(at), d = Math.hypot(p[0] - x, p[1] - y); if (p[2] > .5 && p[2] < 90 && d < Math.min(least, 8 + 420 / p[2]) && k.before(p, 3) === null) { least = d; k.crowd = { who, at, far: p[2] } } } return k.crowd
}
// The point of a thing that one points at: along the line of sight, as far away as the last glance has said.
export function pointAt(k, far, [x, y] = k.aim) { const { camera } = k.stage, V = camera.position.constructor, d = new V(2 * x / k.W - 1, 1 - 2 * y / k.H, .5).unproject(camera).sub(camera.position).normalize(), { x: X, y: Y, z: Z } = camera.position; return [X + d.x * far, Y + d.y * far, Z + d.z * far] }
// #region landAt
// The point of the land, or of the water, that one sees there: along the line of sight until it is below the ground. null: only the sky.
export function landAt(k, [x, y] = k.aim, far = 320) {
  const { camera } = k.stage, V = camera.position.constructor, d = new V(2 * x / k.W - 1, 1 - 2 * y / k.H, .5).unproject(camera).sub(camera.position).normalize(), { x: X, y: Y, z: Z } = camera.position, f = (a, b) => Math.max(k.walk.height(a, b), k.level); let near = 0
  for (let t = .5; t < far; t += Math.max(.25, t * .02)) { if (Y + d.y * t < f(X + d.x * t, Z + d.z * t)) { let a = near, b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (Y + d.y * m < f(X + d.x * m, Z + d.z * m)) b = m; else a = m } return [X + d.x * b, f(X + d.x * b, Z + d.z * b), Z + d.z * b, b] } near = t } return null
}
// #endregion
