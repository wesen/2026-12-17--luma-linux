// The islet of chapter 27: a world on one page.
import { atlas } from './systems.js'
import { isle, chimney, rain, woods, hut } from './pages.js'

export const islet = atlas('Islet').with(isle({ wide: 80 })).with(chimney()).with(rain()).with(woods()).with(hut()).seed(142)
