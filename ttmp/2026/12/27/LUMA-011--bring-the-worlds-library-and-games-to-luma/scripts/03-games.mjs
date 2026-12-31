// From each extracted game root, run with Node. Use a fresh process per product.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const get = name => import(pathToFileURL(resolve("site/lib",name+".js")))
await get("even")
await get("reverie")
const {atlas}=await get("atlas")
for (const seed of [1,2]) {
  const opts=seed===1 ? {seed} : {seed,shape:"any"} // floorOf in each floorcode.js imports browser UI
  const world=atlas(opts)
  console.log(JSON.stringify({opts,seed:world.seed,ways:world.ways.length,wonders:world.wonders.length,finds:world.finds.length,layers:world.grown.layers.length,first:world.wonders[0]?.key}))
}
