import { landing } from './landing.js'
import { fen } from './fen.js'
import { forest } from './forest.js'
import { terraces } from './terraces.js'
import { throat } from './throat.js'
import { hollow } from './hollow.js'
import { spire } from './spire.js'
import { yard } from './yard.js'
import { moor } from './moor.js'
import { sands } from './sands.js'

import { REGIONS as PLAN } from '../region.js'

const HEAP = { paint: ['#23211f', '#d8231a'] }, named = r => ({ ...r, paint: (PLAN[r.key] ?? HEAP).paint })
export const REGIONS = [landing, fen, forest, terraces, throat, hollow, spire, yard, moor, sands].map(named)
export { landing, fen, forest, terraces, throat, hollow, spire, yard, moor, sands }
