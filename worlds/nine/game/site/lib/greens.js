// What grows in Ninety-Nine, as a list for whoever wants to take it from a shelf or plant it somewhere else.
//   name, says      what it is called, and one sentence about it
//   make            the function of the kit that makes it (kit.js). It takes the numbers below, and any of them may be left out
//   numbers         what one can turn: { height: [usual, least, most, step] }
//   role            what it can be in another valley (chapter 28): tree, bush, herb, cover, landmark, giant, lamp, swarm. on: where it stands: floor, water, wall. front: the side from which it is meant to be seen, in degrees, or null
//   small           other numbers for that role, if the usual ones are too large for it
import * as kit from './kit.js'

const plants = [
  ['combed tree', 'Its bark is hair. Somebody combs it, and somebody has left the comb.', kit.combtree, { form: [0, 0, 2, 1], height: [38, 10, 46, 1], wide: [5.4, 1.4, 9, .2], falls: [40, 0, 70, 1], reach: [9.5, 2, 15, .5], arms: [2, 0, 4, 1], combs: [2, 0, 9, 1] }, { role: 'giant', small: { height: 11.2, wide: 1.8, reach: 3.2, comb: 1, falls: 28 }, also: 'tree', tags: ['plant', 'old'], front: 0 }],
  ['oldest tree', 'A rope of straw says that nothing behind it belongs to us.', kit.eldest, { height: [46, 18, 52, 1], wide: [9.6, 4, 12, .2], combs: [9, 0, 20, 1], rope: [4.4, 0, 8, .1] }, { role: 'landmark', small: { height: 32, wide: 6.6, reach: 10, rope: 3.2 }, tags: ['plant', 'old'], front: 0 }],
  ['wet tree', 'Its hair has come down, and lies on the ground around it.', kit.wettree, { height: [30, 14, 40, 1], train: [13, 6, 20, .5], gap: [.34, 0, 1.2, .02], rope: [0, 0, 6, .1] }, { role: 'landmark', tags: ['plant', 'old'], front: 0 }],
  ['parting', 'A white line on the ground. It looks like a way, and it is one.', kit.partedway, { long: [3, 1, 6, .5], wide: [5.5, 1, 8, .5], line: [.46, .1, 1.2, .02] }, { role: 'cover', tags: ['plant'], front: 90 }],
  ['red lily', 'It has no leaves. They come when the flower is gone.', kit.redlily, { height: [.56, .2, 1.2, .02], size: [.088, .04, .3, .004] }, { role: 'herb', tags: ['plant', 'flower'], front: null }],
  ['red lilies', 'Where they stand in a row, there was a way.', kit.redlilies, { many: [16, 3, 30, 1], long: [1.7, .5, 4, .1], deep: [.7, .1, 2, .1], buds: [.12, 0, 1, .02] }, { role: 'herb', tags: ['plant', 'flower'], front: 0 }],
  ['row of hair', 'It is planted in rows, a hand apart, in black water.', kit.hairrow, { height: [.85, .2, 2.4, .05], nod: [.62, 0, 1.3, .02], way: [0, 0, 180, 5], thick: [1, .4, 2, .1] }, { role: 'herb', on: 'water', tags: ['plant'], front: 90 }],
  ['stubble', 'Somebody has cut it very neatly.', kit.hairstubble, { height: [.16, .04, .5, .02] }, { role: 'cover', tags: ['plant'], front: null }],
  ['sheaves', 'Hair hangs over the bars until it is dry.', kit.hairrack, { bars: [2, 1, 4, 1], long: [5.4, 2, 9, .2], drop: [.95, .4, 1.4, .05], gaps: [.10, 0, .8, .02] }, { role: 'bush', small: { bars: 1, long: 3.4 }, tags: ['made'], front: 0 }],
  ['stack', 'In the fog one takes it for somebody who stands there.', kit.hairstack, { height: [2.5, 1, 4, .1], wide: [1.5, .6, 2.6, .1], hat: [1, 0, 1, 1] }, { role: 'bush', small: { height: 1.7, wide: 1.1 }, tags: ['made'], front: null }],
  ['tree of faces', 'At the end of every branch there is room for one.', kit.facetree, { height: [9.5, 4, 14, .5], faces: [24, 0, 40, 1], buds: [14, 0, 40, 1], size: [.27, .12, .8, .01], form: [0, 0, 1, 1] }, { role: 'tree', tags: ['plant', 'old', 'flower'], front: null }],
  ['persimmon', 'One fruit is left. It is always one.', kit.persimmon, { height: [6.8, 3, 11, .2], fruit: [.060, .03, .4, .005] }, { role: 'tree', tags: ['plant'], front: null }],
  ['bamboo', 'It stands a little closer every time. Look at its tips.', kit.fingergrove, { height: [11, 2, 16, .5], many: [9, 1, 16, 1], thick: [.062, .02, .2, .004], bow: [.022, 0, .2, .004] }, { role: 'tree', tags: ['plant'], front: null }],
  ['pine', 'Its longest branch is held up from below. Count the props.', kit.proppedpine, { long: [11, 5, 16, .5], props: [14, 3, 24, 1] }, { role: 'tree', tags: ['plant', 'old'], front: 0 }],
  ['gourds', 'Somebody has turned all of them so that they look at the way.', kit.gourdrow, { many: [7, 1, 12, 1], haired: [5, -1, 11, 1], high: [2.1, 1.2, 3, .1] }, { role: 'bush', tags: ['plant', 'made'], front: 0 }],
  ['ivy', 'Leaf over leaf, flat on the wall, and all of them point down.', kit.handivy, { wide: [3, .8, 6, .2], high: [3.6, 1, 7, .2], many: [170, 10, 300, 10] }, { role: 'cover', on: 'wall', small: { wide: 1.6, high: .7, many: 36 }, tags: ['plant'], front: 0 }],
  ['mushrooms', 'They sleep. Nobody knows since when.', kit.lidcaps, { height: [.34, .1, 1.6, .02], many: [5, 1, 12, 1] }, { role: 'herb', tags: ['plant'], front: 0 }],
  ['lotus', 'They hold their breath as long as somebody looks.', kit.lotusleaf, { size: [.72, .2, 2, .05], high: [0, 0, 1.8, .05] }, { role: 'cover', on: 'water', tags: ['plant'], front: null }],
  ['name moss', 'It likes writing best. It has eaten a word, and keeps its form.', kit.namemoss, { text: 'TSUKUMO', high: [.30, .08, 1.2, .02], eaten: [1, 0, 1, .02], thick: [1, .4, 2, .1] }, { role: 'cover', on: 'wall', tags: ['plant'], front: 0 }],
  ['crossed roots', 'It has been sitting here for a long time.', kit.crossroots, { size: [1, .3, 2.4, .05], over: [1, -1, 1, 2] }, { role: 'tree', tags: ['plant', 'old'], front: 0 }],
  ['young fern', 'It is rolled up. Go past it slowly.', kit.fernshoots, { size: [1.7, .4, 4, .1], open: [0, 0, 1, .02] }, { role: 'herb', small: { size: 1.1 }, tags: ['plant'], front: null }],
  ['arm', 'It comes out of the water, end first, and what it finds it keeps.', kit.arm, { long: [6, 2, 14, .5], thick: [.20, .04, .6, .02], far: [2.2, .2, 7, .1], high: [1, -.4, 5, .1], curl: [1.1, .05, 3, .05], out: [1, .1, 1, .02] }, { role: 'bush', on: 'water', small: { long: 5, thick: .14 }, tags: ['alive'], front: 90 }],
]
// Whoever makes a list of everything finds the same three things on every function: make.about = { name, says, numbers }.
export const greens = () => plants.map(([name, says, make, numbers, { role, on = 'floor', small = {}, also = null, tags = [], front = null }]) => { make.about ??= { name, says, numbers }; return { name, says, make, numbers, role, on, small, also, tags, front } })
